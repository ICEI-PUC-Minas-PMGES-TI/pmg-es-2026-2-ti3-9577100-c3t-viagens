package backend.backend.repository;

import backend.backend.enums.StatusLembreteCheckin;
import backend.backend.model.LembreteCheckin;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LembreteCheckinRepository extends JpaRepository<LembreteCheckin, Long> {

    Optional<LembreteCheckin> findByViagemId(Long viagemId);

    List<LembreteCheckin> findAllByOrderByUltimaTentativaEmDesc();

    List<LembreteCheckin> findByStatusOrderByUltimaTentativaEmDesc(StatusLembreteCheckin status);
}
