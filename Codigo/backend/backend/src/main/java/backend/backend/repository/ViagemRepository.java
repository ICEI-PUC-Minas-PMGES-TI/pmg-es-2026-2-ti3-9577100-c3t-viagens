package backend.backend.repository;

import backend.backend.model.Viagem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ViagemRepository extends JpaRepository<Viagem, Long> {

    List<Viagem> findByClienteId(Long clienteId);

    List<Viagem> findAllByOrderByCriadaEmDesc();
}
