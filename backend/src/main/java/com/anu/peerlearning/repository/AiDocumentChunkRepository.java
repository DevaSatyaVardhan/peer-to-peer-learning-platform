package com.anu.peerlearning.repository;

import com.anu.peerlearning.entity.AiDocumentChunk;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AiDocumentChunkRepository extends JpaRepository<AiDocumentChunk, Long> {

    List<AiDocumentChunk> findByUserIdAndSubject(Long userId, String subject);

    void deleteByUserIdAndSubject(Long userId, String subject);
}
