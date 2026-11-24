package backend.backend.repository;

import backend.backend.model.TokenAcesso;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TokenAcessoRepository extends JpaRepository<TokenAcesso, Long> {

    Optional<TokenAcesso> findByTokenHash(String tokenHash);

    @Modifying
    @Query("update TokenAcesso t set t.revogado = true where t.adminId = :adminId and t.revogado = false")
    int revogarTodosDoAdmin(@Param("adminId") Long adminId);
}
