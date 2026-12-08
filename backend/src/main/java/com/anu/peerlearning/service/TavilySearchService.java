package com.anu.peerlearning.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class TavilySearchService {

    private static final Logger logger = LoggerFactory.getLogger(TavilySearchService.class);
    private final RestClient restClient = createRestClient();

    @Value("${tavily.api-key:}")
    private String apiKey;

    private static RestClient createRestClient() {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(10));
        requestFactory.setReadTimeout(Duration.ofSeconds(30));
        return RestClient.builder().requestFactory(requestFactory).build();
    }

    public String search(String query) {
        if (apiKey == null || apiKey.isBlank()) {
            return "";
        }

        try {
            Map<?, ?> response = restClient.post()
                .uri("https://api.tavily.com/search")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                    "api_key", apiKey,
                    "query", query,
                    "search_depth", "advanced",
                    "max_results", 5,
                    "include_answer", true
                ))
                .retrieve()
                .body(Map.class);
            return formatResults(response);
        } catch (RestClientException exception) {
            logger.warn("Tavily live search failed: {}", exception.getMessage());
            return "";
        }
    }

    private String formatResults(Map<?, ?> response) {
        if (response == null) {
            return "";
        }

        List<String> lines = new ArrayList<>();
        Object answer = response.get("answer");
        if (answer instanceof String answerText && !answerText.isBlank()) {
            lines.add("Tavily summary: " + answerText.trim());
        }

        Object rawResults = response.get("results");
        if (rawResults instanceof List<?> results) {
            int sourceNumber = 1;
            for (Object rawResult : results) {
                if (!(rawResult instanceof Map<?, ?> result)) {
                    continue;
                }
                String title = value(result.get("title"));
                String url = value(result.get("url"));
                String content = value(result.get("content"));
                if (title.isBlank() && content.isBlank()) {
                    continue;
                }
                lines.add(sourceNumber++ + ". " + title + (url.isBlank() ? "" : " (" + url + ")") + "\n" + content);
            }
        }
        return String.join("\n\n", lines);
    }

    private static String value(Object value) {
        return value == null ? "" : String.valueOf(value).trim();
    }
}
