package com.anu.peerlearning.controller;

import com.anu.peerlearning.entity.Comment;
import com.anu.peerlearning.service.CommentService;
import com.anu.peerlearning.dto.CommentRequest;
import com.anu.peerlearning.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/videos/{videoId}/comments")
public class CommentController {

    @Autowired
    private CommentService commentService;

    @PostMapping
    public ResponseEntity<?> addComment(@PathVariable Long videoId, @Valid @RequestBody CommentRequest request) {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal)) {
                throw new RuntimeException("Unauthorized");
            }

            UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
            request.setStudentRollNumber(principal.getRollNumber());

            Comment comment = commentService.addComment(videoId, request);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Comment added successfully");
            response.put("comment", toCommentPayload(comment));
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @GetMapping
    public ResponseEntity<?> getComments(@PathVariable Long videoId) {
        try {
            List<Map<String, Object>> comments = commentService.getCommentsByVideoId(videoId).stream()
                    .map(CommentController::toCommentPayload)
                    .toList();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("comments", comments);
            response.put("count", comments.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    private static Map<String, Object> toCommentPayload(Comment comment) {
        Map<String, Object> studentMap = new HashMap<>();
        String uploaderName = null;
        String uploaderRollNumber = null;
        if (comment.getStudent() != null) {
            uploaderName = comment.getStudent().getFullName();
            uploaderRollNumber = comment.getStudent().getRollNumber();
            studentMap.put("id", comment.getStudent().getId());
            studentMap.put("fullName", uploaderName);
            studentMap.put("rollNumber", uploaderRollNumber);
            studentMap.put("department", comment.getStudent().getDepartment());
        }
        Map<String, Object> payload = new HashMap<>();
        payload.put("id", comment.getId());
        payload.put("commentText", comment.getCommentText());
        payload.put("commentDate", comment.getCommentDate());
        payload.put("uploaderName", uploaderName);
        payload.put("uploaderRollNumber", uploaderRollNumber);
        payload.put("student", studentMap);
        return payload;
    }
}
