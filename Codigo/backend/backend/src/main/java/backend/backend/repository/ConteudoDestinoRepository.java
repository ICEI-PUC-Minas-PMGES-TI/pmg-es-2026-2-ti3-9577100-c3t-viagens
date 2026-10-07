package backend.backend.repository;

import backend.backend.model.ConteudoDestino;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConteudoDestinoRepository extends JpaRepository<ConteudoDestino, Long> {

    /** Busca pela chave normalizada (minusculas, sem espacos nas pontas), que e unica no banco. */
    Optional<ConteudoDestino> findByDestinoChave(String destinoChave);

    List<ConteudoDestino> findAllByOrderByDestinoAsc();
}
