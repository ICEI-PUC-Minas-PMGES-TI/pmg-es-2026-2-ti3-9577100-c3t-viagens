package backend.backend.repository;

import backend.backend.model.SolicitacaoReserva;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SolicitacaoReservaRepository extends JpaRepository<SolicitacaoReserva, Long> {

    List<SolicitacaoReserva> findByClienteId(Long clienteId);

    // Todas as mutacoes usam o mesmo lock, inclusive edicao e cancelamento.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from SolicitacaoReserva s where s.id = :id")
    Optional<SolicitacaoReserva> buscarParaAtualizar(@Param("id") Long id);
}
