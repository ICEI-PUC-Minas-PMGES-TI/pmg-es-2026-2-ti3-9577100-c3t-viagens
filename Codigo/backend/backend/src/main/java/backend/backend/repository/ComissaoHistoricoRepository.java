package backend.backend.repository;

import backend.backend.model.ComissaoHistorico;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ComissaoHistoricoRepository extends JpaRepository<ComissaoHistorico, Long> {

    List<ComissaoHistorico> findByComissaoIdOrderByRegistradoEmDescIdDesc(Long comissaoId);
}
