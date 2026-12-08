package com.anu.peerlearning.service;

import com.anu.peerlearning.entity.AiDocumentChunk;
import com.anu.peerlearning.repository.AiDocumentChunkRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
public class AiDocumentService {

    private static final int CHUNK_SIZE = 800;
    private static final int CHUNK_OVERLAP = 100;
    private static final int MAX_OCR_PAGES = 5;
    private static final int EMBEDDING_BATCH_SIZE = 50;

    private final EmbeddingModel embeddingModel;
    private final AiDocumentChunkRepository repository;
    private final AiDocumentPersistenceService persistenceService;

    @Value("${ai.ocr.executable:tesseract}")
    private String tesseractExecutable;

    public AiDocumentService(
        EmbeddingModel embeddingModel,
        AiDocumentChunkRepository repository,
        AiDocumentPersistenceService persistenceService
    ) {
        this.embeddingModel = embeddingModel;
        this.repository = repository;
        this.persistenceService = persistenceService;
    }

    public int indexPdf(MultipartFile file, Long userId, String subject) throws IOException {
        requireFile(file);
        String filename = safeFilename(file.getOriginalFilename(), "document.pdf");
        String text = extractPdfText(file.getBytes());
        return indexText(text, userId, subject, filename);
    }

    public int indexImage(MultipartFile file, Long userId, String subject) throws IOException {
        requireFile(file);
        String filename = safeFilename(file.getOriginalFilename(), "image");
        BufferedImage image;
        try (var input = file.getInputStream()) {
            image = ImageIO.read(input);
        }
        if (image == null) {
            throw new IllegalArgumentException("The uploaded image could not be decoded.");
        }
        return indexText(runOcr(image), userId, subject, filename);
    }

    public String retrieve(Long userId, String subject, String question, int limit) {
        List<String> subjects = new ArrayList<>();
        subjects.add(normalizeSubject(subject));
        subjects.add("General");
        subjects.add("default");

        for (String candidate : subjects.stream().distinct().toList()) {
            List<AiDocumentChunk> chunks = repository.findByUserIdAndSubject(userId, candidate);
            if (chunks.isEmpty()) {
                continue;
            }

            float[] queryEmbedding = embeddingModel.embed(question);
            List<AiDocumentChunk> bestMatches = chunks.stream()
                .map(chunk -> Map.entry(chunk, cosineSimilarity(queryEmbedding, decodeEmbedding(chunk.getEmbedding()))))
                .sorted(Map.Entry.<AiDocumentChunk, Double>comparingByValue().reversed())
                .limit(limit)
                .map(Map.Entry::getKey)
                .toList();
            if (!bestMatches.isEmpty()) {
                return bestMatches.stream()
                    .map(chunk -> "Source: " + chunk.getFilename() + "\n" + chunk.getContent())
                    .reduce((left, right) -> left + "\n\n" + right)
                    .orElse("");
            }
        }
        return "";
    }

    private int replaceDocument(Long userId, String subject, String filename, List<String> chunks) {
        List<float[]> vectors = embedInBatches(chunks);
        List<AiDocumentChunk> indexedChunks = new ArrayList<>(chunks.size());
        for (int i = 0; i < chunks.size(); i++) {
            indexedChunks.add(new AiDocumentChunk(
                userId,
                subject,
                filename,
                chunks.get(i),
                encodeEmbedding(vectors.get(i))
            ));
        }

        return persistenceService.replace(userId, subject, indexedChunks);
    }

    private List<float[]> embedInBatches(List<String> chunks) {
        List<float[]> vectors = new ArrayList<>(chunks.size());
        for (int start = 0; start < chunks.size(); start += EMBEDDING_BATCH_SIZE) {
            int end = Math.min(start + EMBEDDING_BATCH_SIZE, chunks.size());
            vectors.addAll(embeddingModel.embed(chunks.subList(start, end)));
        }
        return vectors;
    }

    private int indexText(String text, Long userId, String subject, String filename) {
        List<String> chunks = splitText(text);
        if (chunks.isEmpty()) {
            throw new IllegalArgumentException("No readable text was found in the uploaded file.");
        }
        return replaceDocument(userId, normalizeSubject(subject), filename, chunks);
    }

    private String extractPdfText(byte[] contents) throws IOException {
        List<String> pages = new ArrayList<>();
        try (PDDocument pdf = Loader.loadPDF(contents)) {
            PDFTextStripper stripper = new PDFTextStripper();
            PDFRenderer renderer = new PDFRenderer(pdf);
            int ocrPages = 0;
            for (int pageIndex = 0; pageIndex < pdf.getNumberOfPages(); pageIndex++) {
                stripper.setStartPage(pageIndex + 1);
                stripper.setEndPage(pageIndex + 1);
                String pageText = stripper.getText(pdf).trim();
                if (!pageText.isEmpty()) {
                    pages.add(pageText);
                    continue;
                }
                if (ocrPages >= MAX_OCR_PAGES) {
                    break;
                }
                pages.add(runOcr(renderer.renderImageWithDPI(pageIndex, 200)));
                ocrPages++;
            }
        }
        return String.join("\n", pages).trim();
    }

    private String runOcr(BufferedImage image) throws IOException {
        Path imagePath = Files.createTempFile("peer-learning-ai-", ".png");
        Path outputPath = Files.createTempFile("peer-learning-ai-ocr-", ".txt");
        Path errorPath = Files.createTempFile("peer-learning-ai-ocr-error-", ".txt");
        try {
            if (!ImageIO.write(image, "png", imagePath.toFile())) {
                throw new IOException("Unable to prepare image for OCR.");
            }

            Process process = new ProcessBuilder(
                tesseractExecutable,
                imagePath.toString(),
                "stdout",
                "-l",
                "eng"
            ).redirectOutput(outputPath.toFile())
                .redirectError(errorPath.toFile())
                .start();
            if (!process.waitFor(90, TimeUnit.SECONDS)) {
                process.destroyForcibly();
                throw new IOException("OCR processing exceeded the 90-second limit.");
            }
            if (process.exitValue() != 0) {
                String error = Files.readString(errorPath, StandardCharsets.UTF_8).trim();
                throw new IOException("OCR failed: " + (error.isEmpty() ? "Tesseract returned an error." : error));
            }
            return Files.readString(outputPath, StandardCharsets.UTF_8).trim();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IOException("OCR processing was interrupted.", exception);
        } finally {
            Files.deleteIfExists(imagePath);
            Files.deleteIfExists(outputPath);
            Files.deleteIfExists(errorPath);
        }
    }

    static List<String> splitText(String text) {
        String cleaned = (text == null) ? "" : text.trim();
        if (cleaned.isEmpty()) {
            return List.of();
        }

        List<String> chunks = new ArrayList<>();
        int start = 0;
        while (start < cleaned.length()) {
            int end = Math.min(start + CHUNK_SIZE, cleaned.length());
            if (end < cleaned.length()) {
                int boundary = cleaned.lastIndexOf(' ', end);
                if (boundary > start + CHUNK_SIZE / 2) {
                    end = boundary;
                }
            }
            chunks.add(cleaned.substring(start, end).trim());
            if (end == cleaned.length()) {
                break;
            }
            start = Math.max(start + 1, end - CHUNK_OVERLAP);
        }
        return chunks.stream().filter(chunk -> !chunk.isEmpty()).toList();
    }

    static double cosineSimilarity(float[] left, float[] right) {
        if (left.length != right.length || left.length == 0) {
            return 0.0;
        }
        double dot = 0.0;
        double leftMagnitude = 0.0;
        double rightMagnitude = 0.0;
        for (int i = 0; i < left.length; i++) {
            dot += left[i] * right[i];
            leftMagnitude += left[i] * left[i];
            rightMagnitude += right[i] * right[i];
        }
        if (leftMagnitude == 0.0 || rightMagnitude == 0.0) {
            return 0.0;
        }
        return dot / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
    }

    private static byte[] encodeEmbedding(float[] embedding) {
        ByteBuffer buffer = ByteBuffer.allocate(embedding.length * Float.BYTES).order(ByteOrder.LITTLE_ENDIAN);
        for (float value : embedding) {
            buffer.putFloat(value);
        }
        return buffer.array();
    }

    private static float[] decodeEmbedding(byte[] encoded) {
        ByteBuffer buffer = ByteBuffer.wrap(encoded).order(ByteOrder.LITTLE_ENDIAN);
        float[] embedding = new float[encoded.length / Float.BYTES];
        for (int i = 0; i < embedding.length; i++) {
            embedding[i] = buffer.getFloat();
        }
        return embedding;
    }

    private static void requireFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a non-empty file to upload.");
        }
    }

    private static String safeFilename(String filename, String fallback) {
        String normalized = (filename == null) ? "" : filename.replace('\\', '/');
        String result = normalized.substring(normalized.lastIndexOf('/') + 1).trim();
        return result.isEmpty() ? fallback : result;
    }

    private static String normalizeSubject(String subject) {
        return (subject == null || subject.isBlank()) ? "General" : subject.trim();
    }
}
