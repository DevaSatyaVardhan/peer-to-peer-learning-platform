package com.anu.peerlearning.service;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AiDocumentServiceTest {

    @Test
    void splitTextKeepsConfiguredOverlapAndBoundsChunkSize() {
        String text = "0123456789".repeat(200);

        List<String> chunks = AiDocumentService.splitText(text);

        assertTrue(chunks.size() > 1);
        assertTrue(chunks.stream().allMatch(chunk -> chunk.length() <= 800));
        assertEquals(chunks.get(0).substring(700), chunks.get(1).substring(0, 100));
    }

    @Test
    void cosineSimilarityHandlesMatchingAndIncompatibleVectors() {
        assertEquals(1.0, AiDocumentService.cosineSimilarity(new float[] {1, 2}, new float[] {1, 2}), 0.0001);
        assertEquals(0.0, AiDocumentService.cosineSimilarity(new float[] {1, 0}, new float[] {0, 1}), 0.0001);
        assertEquals(0.0, AiDocumentService.cosineSimilarity(new float[] {1}, new float[] {1, 2}), 0.0001);
    }

    @Test
    void liveSearchDetectionDoesNotTreatWordSubstringsAsTimeSensitive() {
        assertFalse(AiAgentGatewayService.isLiveWebQuery("How do I know the difference?"));
        assertTrue(AiAgentGatewayService.isLiveWebQuery("What is the latest weather forecast?"));
    }
}
