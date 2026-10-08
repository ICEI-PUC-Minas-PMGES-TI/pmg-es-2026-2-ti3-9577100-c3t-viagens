package backend.backend.repository;

import backend.backend.enums.StatusEnvioVoucher;
import backend.backend.model.Voucher;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VoucherRepository extends JpaRepository<Voucher, Long> {

    Optional<Voucher> findByViagemId(Long viagemId);

    List<Voucher> findByClienteIdOrderByGeradoEmDesc(Long clienteId);

    List<Voucher> findByStatusEnvioOrderByGeradoEmDesc(StatusEnvioVoucher statusEnvio);
}
