package com.anu.peerlearning;

import com.anu.peerlearning.config.SecurityConfig;
import com.anu.peerlearning.config.WebConfig;
import com.anu.peerlearning.controller.CommentController;
import com.anu.peerlearning.controller.LikeController;
import com.anu.peerlearning.entity.Comment;
import com.anu.peerlearning.entity.Like;
import com.anu.peerlearning.entity.Student;
import com.anu.peerlearning.entity.Video;
import com.anu.peerlearning.repository.AiDocumentChunkRepository;
import com.anu.peerlearning.security.JwtTokenProvider;
import com.anu.peerlearning.service.AiChatMemoryService;
import com.anu.peerlearning.service.AiDocumentPersistenceService;
import com.anu.peerlearning.service.AiDocumentService;
import com.anu.peerlearning.service.CommentService;
import com.anu.peerlearning.service.LikeService;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.lang.reflect.Method;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.head;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {LikeController.class, CommentController.class})
@Import({SecurityConfig.class, WebConfig.class})
class BackendFixesTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private LikeService likeService;

    @MockitoBean
    private CommentService commentService;

    @MockitoBean
    private JwtTokenProvider jwtTokenProvider;

    private void stubStudentToken() {
        when(jwtTokenProvider.validateToken("test-token")).thenReturn(true);
        when(jwtTokenProvider.getUserEmailFromToken("test-token")).thenReturn("test@example.com");
        when(jwtTokenProvider.getUserIdFromToken("test-token")).thenReturn(9L);
        when(jwtTokenProvider.getRoleFromToken("test-token")).thenReturn("ROLE_STUDENT");
        when(jwtTokenProvider.getRollNumberFromToken("test-token")).thenReturn("228867601006");
        when(jwtTokenProvider.getFullNameFromToken("test-token")).thenReturn("Test Student");
        when(jwtTokenProvider.getDepartmentFromToken("test-token")).thenReturn("CSE");
    }

    @Test
    void unauthenticatedLikeAndCommentPostsAreRejectedWithoutPatternParse500() throws Exception {
        mockMvc.perform(post("/videos/15/likes"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/videos/15/comments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"commentText\":\"Nice video\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void authenticatedStudentCanLikeCommentAndFetchCleanPayloads() throws Exception {
        Student student = new Student("Test Student", "CSE", "228867601006", "secret@example.com");
        student.setId(9L);
        Video video = new Video("Java Intro", "Desc", "CSE", "Java", "http://localhost:8080/api/uploads/sample.mp4", student);
        video.setId(15L);

        Like like = new Like(video, student);
        like.setId(1L);
        Comment comment = new Comment(video, student, "Great explanation!");
        comment.setId(2L);

        stubStudentToken();
        when(likeService.likeVideo(15L, "228867601006")).thenReturn(like);
        when(likeService.getLikesByVideoId(15L)).thenReturn(List.of(like));
        when(likeService.getLikeCountByVideoId(15L)).thenReturn(1L);

        when(commentService.addComment(eq(15L), any())).thenReturn(comment);
        when(commentService.getCommentsByVideoId(15L)).thenReturn(List.of(comment));

        mockMvc.perform(post("/videos/15/likes").header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.like.student.fullName").value("Test Student"))
                .andExpect(jsonPath("$.like.student.email").doesNotExist());

        mockMvc.perform(get("/videos/15/likes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").value(1))
                .andExpect(jsonPath("$.likes[0].student.rollNumber").value("228867601006"));

        mockMvc.perform(post("/videos/15/comments")
                        .header("Authorization", "Bearer test-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"commentText\":\"Great explanation!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.comment.uploaderName").value("Test Student"))
                .andExpect(jsonPath("$.comment.student.email").doesNotExist());

        mockMvc.perform(get("/videos/15/comments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").value(1))
                .andExpect(jsonPath("$.comments[0].commentText").value("Great explanation!"));
    }

    @Test
    void uploadDirectoryResolvesExistingParentUploadsFolderAndAllowsGetHead() throws Exception {
        WebConfig config = new WebConfig();
        Path resolved = config.uploadDirectory();
        assertTrue(Files.isDirectory(resolved), "Expected resolved upload directory to exist: " + resolved);

        mockMvc.perform(get("/uploads/nonexistent.mp4"))
                .andExpect(status().isNotFound());
        mockMvc.perform(head("/uploads/nonexistent.mp4"))
                .andExpect(status().isNotFound());
    }

    @Test
    void aiChatMemoryClearIsTransactionalAndPdfIndexingBatchesEmbeddings() throws Exception {
        Method clearMethod = AiChatMemoryService.class.getMethod("clear", Long.class);
        assertNotNull(clearMethod.getAnnotation(Transactional.class), "AiChatMemoryService.clear must be @Transactional");

        EmbeddingModel embeddingModel = mock(EmbeddingModel.class);
        when(embeddingModel.embed(anyList())).thenAnswer(invocation -> {
            List<String> texts = invocation.getArgument(0);
            return texts.stream().map(t -> new float[]{0.1f, 0.2f}).toList();
        });
        AiDocumentChunkRepository chunkRepo = mock(AiDocumentChunkRepository.class);
        AiDocumentPersistenceService persistence = new AiDocumentPersistenceService(chunkRepo);
        AiDocumentService service = new AiDocumentService(embeddingModel, chunkRepo, persistence);

        byte[] pdfBytes;
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                cs.newLineAtOffset(50, 700);
                cs.showText("Peer learning study guide for Java polymorphism and inheritance.");
                cs.endText();
            }
            doc.save(out);
            pdfBytes = out.toByteArray();
        }

        MockMultipartFile file = new MockMultipartFile("file", "notes.pdf", "application/pdf", pdfBytes);
        int chunks = service.indexPdf(file, 9L, "General");
        assertEquals(1, chunks);
        SecurityContextHolder.clearContext();
    }
}
