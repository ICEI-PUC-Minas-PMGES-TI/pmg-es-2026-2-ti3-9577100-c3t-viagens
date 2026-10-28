package backend.backend.service;

import backend.backend.exception.ValidacaoException;
import backend.backend.model.Cliente;
import backend.backend.repository.ClienteRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Recuperacao de senha SEM e-mail: o cliente informa e-mail + CPF cadastrados e a nova senha.
 * Se os dois conferirem com o cadastro, a senha e trocada na hora.
 *
 * Protecoes simples:
 *  - a mensagem de erro e sempre a mesma (nao revela se o e-mail existe);
 *  - apos 5 tentativas erradas para o mesmo e-mail, bloqueia por 15 minutos
 *    (controle em memoria; zera se a aplicacao reiniciar).
 *
 * Limitacao: so funciona para clientes que cadastraram CPF (campo opcional).
 */
@Service
public class RecuperacaoSenhaService {

    static final int MAX_TENTATIVAS = 5;
    static final int MINUTOS_BLOQUEIO = 15;
    private static final int TAMANHO_MIN_SENHA = 6;
    private static final String MSG_DADOS_INVALIDOS =
            "Não foi possível redefinir a senha. Confira o e-mail e o CPF informados.";

    private final ClienteRepository clienteRepository;
    private final PasswordEncoder passwordEncoder;
    private final ConcurrentHashMap<String, Tentativas> tentativasPorEmail = new ConcurrentHashMap<>();

    public RecuperacaoSenhaService(ClienteRepository clienteRepository, PasswordEncoder passwordEncoder) {
        this.clienteRepository = clienteRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public void redefinir(String email, String documento, String novaSenha) {
        if (email == null || email.isBlank()) {
            throw new ValidacaoException("email", "Informe o e-mail.");
        }
        if (documento == null || documento.isBlank()) {
            throw new ValidacaoException("documento", "Informe o CPF.");
        }
        if (novaSenha == null || novaSenha.isBlank()) {
            throw new ValidacaoException("novaSenha", "Informe a nova senha.");
        }
        if (novaSenha.length() < TAMANHO_MIN_SENHA) {
            throw new ValidacaoException("novaSenha",
                    "A senha deve ter no mínimo " + TAMANHO_MIN_SENHA + " caracteres.");
        }

        String emailNormalizado = email.trim().toLowerCase();
        verificarBloqueio(emailNormalizado);

        String cpfInformado = documento.replaceAll("\\D", "");
        Cliente cliente = clienteRepository.findByEmail(emailNormalizado).orElse(null);

        if (cliente == null || !cpfConfere(cliente.getDocumento(), cpfInformado)) {
            registrarFalha(emailNormalizado);
            throw new ValidacaoException(null, MSG_DADOS_INVALIDOS);
        }

        tentativasPorEmail.remove(emailNormalizado);
        cliente.setSenhaHash(passwordEncoder.encode(novaSenha));
        clienteRepository.save(cliente);
    }

    private boolean cpfConfere(String cpfCadastrado, String cpfInformado) {
        if (cpfCadastrado == null || cpfInformado.isEmpty()) {
            return false;
        }
        return MessageDigest.isEqual(
                cpfCadastrado.getBytes(StandardCharsets.UTF_8),
                cpfInformado.getBytes(StandardCharsets.UTF_8));
    }

    private void verificarBloqueio(String email) {
        Tentativas t = tentativasPorEmail.get(email);
        if (t == null || t.bloqueadoAte == null) {
            return;
        }
        if (LocalDateTime.now().isBefore(t.bloqueadoAte)) {
            throw new ValidacaoException(null,
                    "Muitas tentativas. Aguarde " + MINUTOS_BLOQUEIO + " minutos e tente novamente.");
        }
        tentativasPorEmail.remove(email);
    }

    private void registrarFalha(String email) {
        tentativasPorEmail.compute(email, (chave, t) -> {
            Tentativas atual = (t == null) ? new Tentativas() : t;
            atual.falhas++;
            if (atual.falhas >= MAX_TENTATIVAS) {
                atual.bloqueadoAte = LocalDateTime.now().plusMinutes(MINUTOS_BLOQUEIO);
            }
            return atual;
        });
    }

    private static class Tentativas {
        int falhas;
        LocalDateTime bloqueadoAte;
    }
}