package backend.backend.model;

import backend.backend.enums.StatusLembreteCheckin;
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
 * Registro do lembrete de check-in de uma viagem (UC11). Ha uma linha por viagem
 * (viagem_id e unico), o que impede linhas duplicadas e, no uso normal (uma unica instancia
 * do servidor), lembretes repetidos.
 *
 * Limite: o envio acontece antes de gravar a linha. Com mais de uma instancia rodando o
 * agendador ao mesmo tempo, as duas podem enviar antes de uma delas perder a corrida no
 * banco. Para varias instancias seria preciso reservar a linha antes de enviar (status
 * transitorio ou @Version) ou usar um lock de agendador (ex.: ShedLock).
 */
@Entity
@Table(name = "lembrete_checkin")
public class LembreteCheckin {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "viagem_id", nullable = false, unique = true)
    private Long viagemId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusLembreteCheckin status;

    @Column(nullable = false)
    private int tentativas;

    @Column(name = "ultima_tentativa_em", nullable = false)
    private LocalDateTime ultimaTentativaEm;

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

    public StatusLembreteCheckin getStatus() {
        return status;
    }

    public void setStatus(StatusLembreteCheckin status) {
        this.status = status;
    }

    public int getTentativas() {
        return tentativas;
    }

    public void setTentativas(int tentativas) {
        this.tentativas = tentativas;
    }

    public LocalDateTime getUltimaTentativaEm() {
        return ultimaTentativaEm;
    }

    public void setUltimaTentativaEm(LocalDateTime ultimaTentativaEm) {
        this.ultimaTentativaEm = ultimaTentativaEm;
    }

    public LocalDateTime getEnviadoEm() {
        return enviadoEm;
    }

    public void setEnviadoEm(LocalDateTime enviadoEm) {
        this.enviadoEm = enviadoEm;
    }
}
