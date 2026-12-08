package com.anu.peerlearning.service;

import com.anu.peerlearning.entity.AiDocumentChunk;
import com.anu.peerlearning.repository.AiDocumentChunkRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AiDocumentPersistenceService {

    private final AiDocumentChunkRepository repository;

    public AiDocumentPersistenceService(AiDocumentChunkRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public int replace(Long userId, String subject, List<AiDocumentChunk> chunks) {
        repository.deleteByUserIdAndSubject(userId, subject);
        repository.saveAll(chunks);
        return chunks.size();
    }
}
