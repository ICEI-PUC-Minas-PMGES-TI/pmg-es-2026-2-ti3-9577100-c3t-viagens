package backend.backend.model;

import backend.backend.enums.StatusEnvioVoucher;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/**
 * Voucher emitido para uma viagem (UC06). Ha no maximo um voucher por viagem
 * (viagem_id e unico). O vinculo com viagem e cliente e feito por FK simples,
 * como em Viagem e SolicitacaoReserva.
 *
 * O conteudo do voucher (HTML) nao e gravado: e gerado na hora do download a partir
 * da viagem, com dados estaticos da reserva e sem nenhum status de voo (RNF1).
 */
@Entity
@Table(name = "voucher")
public class Voucher {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "viagem_id", nullable = false, unique = true)
    private Long viagemId;

    @Column(name = "cliente_id", nullable = false)
    private Long clienteId;

    @Column(nullable = false, unique = true, length = 20)
    private String codigo;

    @Column(name = "gerado_em", nullable = false)
    private LocalDateTime geradoEm;

    @Enumerated(EnumType.STRING)
    @Column(name = "status_envio", nullable = false, length = 20)
    private StatusEnvioVoucher statusEnvio;

    @Column(nullable = false)
    private int tentativas;

    // Motivo curto e generico da ultima falha. Nunca guardar e-mail ou telefone aqui.
    @Column(name = "ultimo_erro", length = 200)
    private String ultimoErro;

    @Column(name = "enviado_em")
    private LocalDateTime enviadoEm;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getViagemId() {
        return viagemId;
    }

    public void setViagemId(Long viagemId) {
        this.viagemId = viagemId;
    }

    public Long getClienteId() {
        return clienteId;
    }

    public void setClienteId(Long clienteId) {
        this.clienteId = clienteId;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public LocalDateTime getGeradoEm() {
        return geradoEm;
    }

    public void setGeradoEm(LocalDateTime geradoEm) {
        this.geradoEm = geradoEm;
    }

    public StatusEnvioVoucher getStatusEnvio() {
        return statusEnvio;
    }

    public void setStatusEnvio(StatusEnvioVoucher statusEnvio) {
        this.statusEnvio = statusEnvio;
    }

    public int getTentativas() {
        return tentativas;
    }

    public void setTentativas(int tentativas) {
        this.tentativas = tentativas;
    }

    public String getUltimoErro() {
        return ultimoErro;
    }

    public void setUltimoErro(String ultimoErro) {
        this.ultimoErro = ultimoErro;
    }

    public LocalDateTime getEnviadoEm() {
        return enviadoEm;
    }

    public void setEnviadoEm(LocalDateTime enviadoEm) {
        this.enviadoEm = enviadoEm;
    }
}
