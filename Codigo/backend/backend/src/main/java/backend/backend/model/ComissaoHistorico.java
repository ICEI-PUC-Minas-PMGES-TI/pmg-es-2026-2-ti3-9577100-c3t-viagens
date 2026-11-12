package backend.backend.model;

import backend.backend.enums.TipoHistoricoComissao;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "comissao_historico", indexes = @Index(name = "idx_comissao_historico_comissao", columnList = "comissao_id"))
public class ComissaoHistorico {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "comissao_id", nullable = false)
    private Long comissaoId;

    @Column(name = "registrado_em", nullable = false)
    private LocalDateTime registradoEm;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoHistoricoComissao tipo;

    @Column(name = "base_calculo", nullable = false, precision = 12, scale = 2)
    private BigDecimal baseCalculo;

    @Column(name = "percentual_regra", nullable = false, precision = 5, scale = 2)
    private BigDecimal percentualRegra;

    @Column(name = "percentual_ajuste", precision = 5, scale = 2)
    private BigDecimal percentualAjuste;

    @Column(name = "percentual_aplicado", nullable = false, precision = 5, scale = 2)
    private BigDecimal percentualAplicado;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valor;

    @Column(length = 300)
    private String justificativa;

    @Column(nullable = false, length = 100)
    private String responsavel;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getComissaoId() {
        return comissaoId;
    }

    public void setComissaoId(Long comissaoId) {
        this.comissaoId = comissaoId;
    }

    public LocalDateTime getRegistradoEm() {
        return registradoEm;
    }

    public void setRegistradoEm(LocalDateTime registradoEm) {
        this.registradoEm = registradoEm;
    }

    public TipoHistoricoComissao getTipo() {
        return tipo;
    }

    public void setTipo(TipoHistoricoComissao tipo) {
        this.tipo = tipo;
    }

    public BigDecimal getBaseCalculo() {
        return baseCalculo;
    }

    public void setBaseCalculo(BigDecimal baseCalculo) {
        this.baseCalculo = baseCalculo;
    }

    public BigDecimal getPercentualRegra() {
        return percentualRegra;
    }

    public void setPercentualRegra(BigDecimal percentualRegra) {
        this.percentualRegra = percentualRegra;
    }

    public BigDecimal getPercentualAjuste() {
        return percentualAjuste;
    }

    public void setPercentualAjuste(BigDecimal percentualAjuste) {
        this.percentualAjuste = percentualAjuste;
    }

    public BigDecimal getPercentualAplicado() {
        return percentualAplicado;
    }

    public void setPercentualAplicado(BigDecimal percentualAplicado) {
        this.percentualAplicado = percentualAplicado;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public void setValor(BigDecimal valor) {
        this.valor = valor;
    }

    public String getJustificativa() {
        return justificativa;
    }

    public void setJustificativa(String justificativa) {
        this.justificativa = justificativa;
    }

    public String getResponsavel() {
        return responsavel;
    }

    public void setResponsavel(String responsavel) {
        this.responsavel = responsavel;
    }
}
