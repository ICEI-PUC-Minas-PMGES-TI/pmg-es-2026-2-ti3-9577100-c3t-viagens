package backend.backend.repository;

import backend.backend.model.SolicitacaoReserva;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SolicitacaoReservaRepository extends JpaRepository<SolicitacaoReserva, Long> {

    List<SolicitacaoReserva> findByClienteId(Long clienteId);
}
