package backend.backend.repository;

import backend.backend.model.AlertaPreco;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AlertaPrecoRepository extends JpaRepository<AlertaPreco, Long> {

    List<AlertaPreco> findByClienteIdOrderByCriadoEmDesc(Long clienteId);
}
