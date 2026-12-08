package com.anu.peerlearning.repository;

import com.anu.peerlearning.entity.Like;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LikeRepository extends JpaRepository<Like, Long> {
    
    @Query("SELECT l FROM Like l JOIN FETCH l.student WHERE l.video.id = :videoId")
    List<Like> findByVideoId(@Param("videoId") Long videoId);
    
    Optional<Like> findByVideoIdAndStudentId(Long videoId, Long studentId);
    
    boolean existsByVideoIdAndStudentId(Long videoId, Long studentId);
    
    long countByVideoId(Long videoId);

    long countByStudentId(Long studentId);
}
