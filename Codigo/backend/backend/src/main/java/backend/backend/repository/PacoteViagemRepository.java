package backend.backend.repository;

import backend.backend.model.PacoteViagem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PacoteViagemRepository extends JpaRepository<PacoteViagem, Long> {

    List<PacoteViagem> findAllByOrderByNomeAsc();

    List<PacoteViagem> findByAtivoTrueOrderByNomeAsc();
}