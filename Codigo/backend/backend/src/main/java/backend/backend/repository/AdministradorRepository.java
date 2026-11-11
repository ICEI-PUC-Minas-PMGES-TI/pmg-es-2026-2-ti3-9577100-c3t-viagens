package backend.backend.repository;

import backend.backend.enums.TipoAdmin;
import backend.backend.model.Administrador;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AdministradorRepository extends JpaRepository<Administrador, Long> {

    Optional<Administrador> findByEmail(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Administrador a where a.tipo = :tipo and (a.ativo is null or a.ativo = true)")
    List<Administrador> findAtivosPorTipoComBloqueio(@Param("tipo") TipoAdmin tipo);
}
