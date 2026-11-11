package backend.backend.repository;

import backend.backend.model.Comissao;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ComissaoRepository extends JpaRepository<Comissao, Long> {

    Optional<Comissao> findByViagemId(Long viagemId);
}
