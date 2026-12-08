package com.anu.peerlearning.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "ai_document_chunks",
    indexes = {
        @Index(name = "idx_ai_chunk_user_subject", columnList = "user_id, subject")
    }
)
public class AiDocumentChunk {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false, length = 255)
    private String subject;

    @Column(nullable = false, length = 255)
    private String filename;

    @Column(nullable = false, columnDefinition = "LONGTEXT")
    private String content;

    @Lob
    @Column(nullable = false, columnDefinition = "LONGBLOB")
    private byte[] embedding;

    protected AiDocumentChunk() {}

    public AiDocumentChunk(Long userId, String subject, String filename, String content, byte[] embedding) {
        this.userId = userId;
        this.subject = subject;
        this.filename = filename;
        this.content = content;
        this.embedding = embedding;
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public String getSubject() {
        return subject;
    }

    public String getFilename() {
        return filename;
    }

    public String getContent() {
        return content;
    }

    public byte[] getEmbedding() {
        return embedding;
    }
}
