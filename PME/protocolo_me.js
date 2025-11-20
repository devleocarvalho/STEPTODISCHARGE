// =========================================================
// protocolo_me.js
// =========================================================

// --- 1. Constantes e Regras de Tempo ---
const INTERVALO_MINIMO_EXAMES = {
    "7 dias a 2 meses incompletos": 24, 
    "2 meses a 2 anos incompletos": 12, 
    "a partir de dois anos": 1         
};
const TEMPO_OBSERVACAO_GERAL = 6; 
const TEMPO_OBSERVACAO_HIPOXIA = 24; 
const PAS_MIN_ADULTO = 100; 
const PAM_MIN_ADULTO = 65;  
const SAT_O2_MIN = 94; 
const TEMP_MIN = 35; 
const DURACAO_APNEIA_SEGUNDOS = 60; // 1 minuto para demonstração. O real é 8 a 10 min.

// --- 2. Estrutura de Dados do Protocolo (EXPANDIDA) ---
let protocolo = {
    "dados_paciente": {
        "nome": "",
        "pai": "",       
        "mae": "",       
        "idade_anos": 0,
        "idade_meses": 0,
        "idade_dias": 0, 
        "data_nascimento": null, 
        "sexo": "",      
        "raca": "",      
        "registro_hospitalar": "", 
        "hospital": "", 
        "causa_coma": "",
        "diagnostico_hipoxico_isquemico": false
    },
    "pre_requisitos": {
        "temperatura_corporal": null,
        "saturacao_o2": null,
        "pressao_sistolica": null,
        "pressao_media": null,
        "drogas_sedativas_excluidas": false,
        "hipotermia_excluida": false, // NOVO
        "tempo_observacao_inicio": null, 
        "tempo_observacao_ok": false,
        "faixa_etaria_aplicada": ""
    },
    "exames_clinicos": [
        {numero: 1, data_hora: null, medico: "", crm: "", especialidade: "", reflexos_ausentes: false, reflexos: { aperceptivo: false, pupilar: false, corneo_palpebral: false, oculocefalico: false, vestibulo_calorico: false, tosse: false } },
        {numero: 2, data_hora: null, medico: "", crm: "", especialidade: "", reflexos_ausentes: false, reflexos: { aperceptivo: false, pupilar: false, corneo_palpebral: false, oculocefalico: false, vestibulo_calorico: false, tosse: false } } 
    ],
    "teste_apneia": {
        "realizado": false,
        "po2_pre_teste": null, // NOVO
        "po2_pos_teste": null, // NOVO
        "pco2_pre_teste": null,
        "pco2_pos_teste": null,
        "resultado_positivo": false,
        "hga_pre_foto": "", 
        "hga_pos_foto": "" 
    },
    "exame_complementar": {
        "tipo": "",
        "outros_citar": "", // NOVO
        "resultado_ausencia_atividade": false
    },
    "conclusao": {
        "confirmada_me": false,
        "hora_obito": null
    }
};

let apneiaInterval;
let intervaloExamesInterval;
let tempoApneiaRestante = DURACAO_APNEIA_SEGUNDOS;

// =========================================================
// 3. Funções de Navegação e Utilitárias
// =========================================================

function exibirEtapa(etapaAtual) {
    const totalEtapas = 7; 
    for (let i = 1; i <= totalEtapas; i++) {
        const etapa = document.getElementById(`etapa-${i}`);
        if (etapa) {
            etapa.style.display = (i === etapaAtual) ? 'block' : 'none';
        }
    }
}

function avancarEtapa(etapaAtual) {
    exibirEtapa(etapaAtual + 1);
}

function voltarEtapa(etapaAtual) {
    if (etapaAtual === 4) { clearInterval(apneiaInterval); document.getElementById('apneia-timer').textContent = "00:00"; }
    if (etapaAtual === 5) { clearInterval(intervaloExamesInterval); }
    if (etapaAtual > 1) { exibirEtapa(etapaAtual - 1); }
}

window.onload = function() {
    exibirEtapa(1);
}


function updateLog(message) {
    const logElement = document.getElementById('log');
    const timestamp = new Date().toLocaleTimeString('pt-BR');
    logElement.innerHTML += `[${timestamp}] ${message}\n`;
    logElement.scrollTop = logElement.scrollHeight;
}

function obterFaixaEtaria(anos, meses) {
    if (anos >= 2) return "a partir de dois anos";
    if (anos >= 0 && meses >= 2) return "2 meses a 2 anos incompletos";
    if (anos === 0 && meses < 2 && meses >= 0) return "7 dias a 2 meses incompletos";
    return "Idade não coberta ou < 7 dias";
}

// =========================================================
// 4. Funções da Etapa 1: Dados Iniciais
// =========================================================

function salvarDadosIniciais() {
    const nome = document.getElementById('p_nome').value;
    const mae = document.getElementById('p_mae').value || '';
    const pai = document.getElementById('p_pai').value || '';
    const dataNascimentoStr = document.getElementById('p_data_nascimento').value;
    const anos = parseInt(document.getElementById('p_anos').value);
    const meses = parseInt(document.getElementById('p_meses').value);
    const dias = parseInt(document.getElementById('p_dias').value);
    const sexo = document.getElementById('p_sexo').value;
    const raca = document.getElementById('p_raca').value;
    const registroHospitalar = document.getElementById('p_registro_hospitalar').value || '';
    const hospital = document.getElementById('p_hospital').value || '';
    const causa = document.getElementById('p_causa').value;
    const inicioObsStr = document.getElementById('p_inicio_obs').value;

    if (!nome || isNaN(anos) || !causa || !inicioObsStr || !dataNascimentoStr || isNaN(dias)) {
        updateLog("ERRO: Preencha todos os campos obrigatórios da Etapa 1.");
        document.getElementById('btn-avancar-1').disabled = true;
        return;
    }

    protocolo.dados_paciente.nome = nome;
    protocolo.dados_paciente.mae = mae;
    protocolo.dados_paciente.pai = pai;
    protocolo.dados_paciente.data_nascimento = new Date(dataNascimentoStr);
    protocolo.dados_paciente.idade_anos = anos;
    protocolo.dados_paciente.idade_meses = meses;
    protocolo.dados_paciente.idade_dias = dias;
    protocolo.dados_paciente.sexo = sexo;
    protocolo.dados_paciente.raca = raca;
    protocolo.dados_paciente.registro_hospitalar = registroHospitalar;
    protocolo.dados_paciente.hospital = hospital;
    protocolo.dados_paciente.causa_coma = causa;
    
    // Simplificando o isHipoxico para boolean
    protocolo.dados_paciente.diagnostico_hipoxico_isquemico = document.getElementById('p_hipoxia').value === 'true';
    protocolo.pre_requisitos.tempo_observacao_inicio = new Date(inicioObsStr);
    protocolo.pre_requisitos.faixa_etaria_aplicada = obterFaixaEtaria(anos, meses);

    updateLog(`Dados do Paciente Salvos. Faixa Etária: ${protocolo.pre_requisitos.faixa_etaria_aplicada}`);
    document.getElementById('btn-avancar-1').disabled = false;
}

// =========================================================
// 5. Funções da Etapa 2: Pré-Requisitos
// =========================================================

function validarTempoObservacao() {
    const agora = new Date();
    const inicio = protocolo.pre_requisitos.tempo_observacao_inicio;
    if (!inicio || isNaN(inicio.getTime())) return false;

    const tempoRequerido = protocolo.dados_paciente.diagnostico_hipoxico_isquemico ? TEMPO_OBSERVACAO_HIPOXIA : TEMPO_OBSERVACAO_GERAL; 
    const tempoDecorridoMs = agora.getTime() - inicio.getTime();
    const tempoDecorridoHoras = tempoDecorridoMs / (1000 * 60 * 60);
    const tempoOK = tempoDecorridoHoras >= tempoRequerido;
    
    if (!tempoOK) { updateLog(`⚠️ Necessário: ${tempoRequerido}h. Decorrido: ${tempoDecorridoHoras.toFixed(2)}h.`); }
    return tempoOK;
}

function validarPreRequisitos() {
    const temp = parseFloat(document.getElementById('p_temp').value);
    const pas = parseFloat(document.getElementById('p_pas').value);
    const pam = parseFloat(document.getElementById('p_pam').value);
    const satO2 = parseFloat(document.getElementById('p_sat').value);
    
    const drogasExcluidas = document.querySelector('input[name="drogas_excluidas"]:checked').value === 'true';
    const hipotermiaExcluida = document.querySelector('input[name="hipotermia_excluida"]:checked').value === 'true';

    protocolo.pre_requisitos.temperatura_corporal = temp;
    protocolo.pre_requisitos.saturacao_o2 = satO2;
    protocolo.pre_requisitos.pressao_sistolica = pas;
    protocolo.pre_requisitos.pressao_media = pam;
    protocolo.pre_requisitos.drogas_sedativas_excluidas = drogasExcluidas;
    protocolo.pre_requisitos.hipotermia_excluida = hipotermiaExcluida;

    let tempOK = temp >= TEMP_MIN;
    let satO2OK = satO2 >= SAT_O2_MIN;
    let tempoObservacaoOK = validarTempoObservacao();
    let paOK = false;
    
    // Regra de PA Mínima (CFM 2173/2017)
    const anos = protocolo.dados_paciente.idade_anos;
    const meses = protocolo.dados_paciente.idade_meses;

    if (anos >= 16) { paOK = pas >= PAS_MIN_ADULTO || pam >= PAM_MIN_ADULTO; } 
    else if (anos >= 7) { paOK = pas >= 90 || pam >= 65; } 
    else if (anos >= 2) { paOK = pas >= 85 || pam >= 62; } 
    else if (meses >= 5 || anos >= 1) { paOK = pas >= 80 || pam >= 60; } 
    else { paOK = pas >= 60 || pam >= 43; }
    
    protocolo.pre_requisitos.hemodinamica_ok = paOK;
    
    // Conclusão da Etapa 2
    if (tempOK && satO2OK && paOK && drogasExcluidas && hipotermiaExcluida && tempoObservacaoOK) {
        updateLog("✅ PRÉ-REQUISITOS CUMPRIDOS. Protocolo pode ser iniciado.");
        document.getElementById('btn-avancar-2').disabled = false;
    } else {
        updateLog("❌ PRÉ-REQUISITOS NÃO CUMPRIDOS. Corrigir as condições antes de prosseguir.");
        document.getElementById('btn-avancar-2').disabled = true;
        if (!tempOK || !hipotermiaExcluida) updateLog(`(Fator Confusão) Hipotermia/Temperatura < ${TEMP_MIN}°C.`);
        if (!paOK) updateLog(`(Fator Confusão) Hipotensão. Corrigir PA.`);
        if (!drogasExcluidas) updateLog(`(Fator Confusão) Drogas sedativas/BNM presentes.`);
    }
}

// =========================================================
// 6. Funções de Captura HGA e Simulação IA
// =========================================================

function simularLeituraIA(tempo) {
    const fileInput = document.getElementById(`hga_${tempo}_foto`);
    const statusElement = document.getElementById(`status_hga_${tempo}`);
    const po2Input = document.getElementById(`po2_${tempo}`);
    const pco2Input = document.getElementById(`pco2_${tempo}`);
    
    if (fileInput.files.length === 0) { statusElement.textContent = "Nenhuma foto selecionada."; return; }

    const fileName = fileInput.files[0].name;
    if (tempo === 'pre') protocolo.teste_apneia.hga_pre_foto = fileName;
    else protocolo.teste_apneia.hga_pos_foto = fileName;
    
    statusElement.textContent = `Foto (${fileName}) carregada. Iniciando leitura por IA...`;
    updateLog(`📷 Foto HGA ${tempo.toUpperCase()} capturada. Simulação de leitura IA iniciada.`);

    po2Input.disabled = true; pco2Input.disabled = true; 

    setTimeout(() => {
        let po2Lido, pco2Lido;
        let leituraSucesso = Math.random() > 0.1; 
        
        if (tempo === 'pre') {
            po2Lido = Math.floor(Math.random() * (250 - 200 + 1)) + 200; // Hiperoxigenacao
            pco2Lido = Math.floor(Math.random() * (45 - 35 + 1)) + 35; // Normocapnia
        } else {
            po2Lido = Math.floor(Math.random() * (150 - 100 + 1)) + 100; // Queda de PO2
            pco2Lido = Math.floor(Math.random() * (65 - 50 + 1)) + 50; // Hipercapnia para positividade
        }

        if (leituraSucesso) {
            po2Input.value = po2Lido; pco2Input.value = pco2Lido;
            po2Input.disabled = false; pco2Input.disabled = false;
            statusElement.innerHTML = `✅ Leitura IA SUCESSO! PaCO₂: <b>${pco2Lido} mmHg</b>.`;
            updateLog(`✅ Leitura IA HGA ${tempo.toUpperCase()} concluída. PaCO₂ lido: ${pco2Lido} mmHg.`);
            
            if (tempo === 'pre') { document.getElementById('btn-iniciar-apneia').disabled = false; }
            if (tempo === 'pos') { document.getElementById('btn-validar-apneia').disabled = false; }

        } else {
            po2Input.disabled = false; pco2Input.disabled = false;
            po2Input.value = ''; pco2Input.value = '';
            statusElement.innerHTML = `❌ Leitura IA FALHA! <span style="color: blue;">(Preencher manual ou tirar nova foto)</span>`;
            updateLog("❌ Leitura IA FALHA. Médico deve preencher manualmente.");
        }
        
    }, 2000); 
}

// =========================================================
// 7. Funções das Etapas 3 e 4: Exame Clínico e Apneia
// =========================================================

function registrarExameClinico(numero) {
    const exame = protocolo.exames_clinicos[numero - 1];
    
    exame.medico = document.getElementById(`medico${numero}_nome`).value;
    exame.crm = document.getElementById(`medico${numero}_crm`).value;
    exame.especialidade = document.getElementById(`medico${numero}_esp`).value;
    
    if (!exame.medico || !exame.crm) { updateLog("ERRO: Preencha NOME e CRM do médico."); return; }

    // Coleta dos Reflexos (True = SIM, ou seja, achado compatível com ME)
    exame.reflexos.aperceptivo = document.getElementById(`r${numero}_aperceptivo`).checked;
    exame.reflexos.pupilar = document.getElementById(`r${numero}_pupilar`).checked;
    exame.reflexos.corneo_palpebral = document.getElementById(`r${numero}_corneo`).checked;
    exame.reflexos.oculocefalico = document.getElementById(`r${numero}_oculocefalico`).checked;
    exame.reflexos.vestibulo_calorico = document.getElementById(`r${numero}_calorico`).checked;
    exame.reflexos.tosse = document.getElementById(`r${numero}_tosse`).checked;

    const todosAusentes = Object.values(exame.reflexos).every(val => val === true);
    exame.reflexos_ausentes = todosAusentes;
    exame.data_hora = new Date(); 

    if (!todosAusentes) {
        updateLog(`❌ ${numero}º Exame Clínico NEGATIVO. Há reflexos de tronco.`);
        document.getElementById(`btn-avancar-${numero}`).disabled = true;
        return;
    }

    updateLog(`✅ ${numero}º Exame Clínico POSITIVO.`);
    
    if (numero === 1) {
        document.getElementById('btn-avancar-3').disabled = false;
    } else if (numero === 2) {
        document.getElementById('btn-avancar-5').disabled = false;
    }
}

function iniciarTesteApneia() {
    const po2Pre = parseFloat(document.getElementById('po2_pre').value);
    const pco2Pre = parseFloat(document.getElementById('pco2_pre').value);
    if (isNaN(pco2Pre) || isNaN(po2Pre)) { updateLog("ERRO: Informe os PaCO₂ e PO₂ Pré-Teste."); return; }

    protocolo.teste_apneia.po2_pre_teste = po2Pre;
    protocolo.teste_apneia.pco2_pre_teste = pco2Pre;

    document.getElementById('btn-iniciar-apneia').disabled = true;
    document.getElementById('hga_pre_foto').disabled = true;
    document.getElementById('po2_pre').disabled = true;
    document.getElementById('pco2_pre').disabled = true;
    
    document.getElementById('btn-interromper-apneia').disabled = false;
    document.getElementById('btn-finalizar-apneia').disabled = false;
    document.getElementById('hga_pos_foto').disabled = false; 
    document.getElementById('btn-validar-apneia').disabled = true; 

    tempoApneiaRestante = DURACAO_APNEIA_SEGUNDOS;

    apneiaInterval = setInterval(() => {
        tempoApneiaRestante--;
        const minutos = Math.floor(tempoApneiaRestante / 60);
        const segundos = tempoApneiaRestante % 60;
        document.getElementById('apneia-timer').textContent = `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;

        if (tempoApneiaRestante <= 0) { pararTesteApneia('completo'); }
    }, 1000);
    
    updateLog("▶️ TESTE DE APNEIA INICIADO.");
}

function pararTesteApneia(motivo) {
    clearInterval(apneiaInterval);
    document.getElementById('btn-interromper-apneia').disabled = true;
    document.getElementById('btn-finalizar-apneia').disabled = true;

    document.getElementById('po2_pos').disabled = false; 
    document.getElementById('pco2_pos').disabled = false; 

    if (motivo === 'interrompido') { updateLog("⚠️ TESTE INTERROMPIDO. Coletar HGA Pós-Teste Imediatamente."); } 
    else { updateLog("🛑 TESTE DE APNEIA FINALIZADO. Coletar HGA Pós-Teste."); }
}

function validarTesteApneia() {
    const po2Pos = parseFloat(document.getElementById('po2_pos').value);
    const pco2Pos = parseFloat(document.getElementById('pco2_pos').value);
    
    if (isNaN(pco2Pos) || isNaN(po2Pos) || !protocolo.teste_apneia.hga_pos_foto) { 
        updateLog("ERRO: Preencha PO2, PCO2 Pós-Teste e anexe a foto."); return; 
    }

    protocolo.teste_apneia.po2_pos_teste = po2Pos;
    protocolo.teste_apneia.pco2_pos_teste = pco2Pos;
    protocolo.teste_apneia.realizado = true;

    const resultadoPositivo = pco2Pos > 55;
    protocolo.teste_apneia.resultado_positivo = resultadoPositivo;

    if (resultadoPositivo) {
        updateLog("✅ TESTE DE APNEIA POSITIVO (PaCO₂ > 55 mmHg).");
        protocolo.exames_clinicos[0].data_hora_validado = new Date(); 
        iniciarContagemIntervalo(protocolo.exames_clinicos[0].data_hora_validado);
        exibirEtapa(5); 

    } else {
        updateLog("❌ TESTE DE APNEIA NEGATIVO/INCONCLUSIVO.");
        exibirEtapa(1); 
    }
}

// =========================================================
// 8. Funções das Etapas 5 e 6: Intervalo e Finalização
// =========================================================

function iniciarContagemIntervalo(horaInicio) {
    const faixaEtaria = protocolo.pre_requisitos.faixa_etaria_aplicada;
    const intervaloMinimo = INTERVALO_MINIMO_EXAMES[faixaEtaria];
    const dataHoraFim = new Date(horaInicio.getTime() + intervaloMinimo *1);
    
    document.getElementById('intervalo-tempo').textContent = `${intervaloMinimo} horas (${faixaEtaria})`;

    intervaloExamesInterval = setInterval(() => {
        const agora = new Date();
        const diferencaMs = dataHoraFim.getTime() - agora.getTime();

        if (diferencaMs <= 0) {
            clearInterval(intervaloExamesInterval);
            document.getElementById('intervalo-restante').textContent = "✅ INTERVALO MÍNIMO CUMPRIDO!";
            document.getElementById('btn-registrar-exame-2').disabled = false; //false
            updateLog(`⏰ INTERVALO MÍNIMO CUMPRIDO. 2º Exame Clínico autorizado.`);
            return;
        }

        const h = Math.floor(diferencaMs / (1));
        const m = Math.floor((diferencaMs % (1)) / (1));
        const s = Math.floor((diferencaMs % (1)) / 1);
        document.getElementById('intervalo-restante').textContent = `Faltam: ${h}h ${m}m ${s}s`;
    }, 1000);
    
    updateLog(`⏰ Contagem do Intervalo de ${intervaloMinimo}h iniciada.`);
}

/*function iniciarContagemIntervalo(horaInicio) {
    const faixaEtaria = protocolo.pre_requisitos.faixa_etaria_aplicada;
    const intervaloMinimo = INTERVALO_MINIMO_EXAMES[faixaEtaria];
    const dataHoraFim = new Date(horaInicio.getTime() + intervaloMinimo * 60 * 60 * 1000);
    
    document.getElementById('intervalo-tempo').textContent = `${intervaloMinimo} horas (${faixaEtaria})`;

    intervaloExamesInterval = setInterval(() => {
        const agora = new Date();
        const diferencaMs = dataHoraFim.getTime() - agora.getTime();

        if (diferencaMs <= 0) {
            clearInterval(intervaloExamesInterval);
            document.getElementById('intervalo-restante').textContent = "✅ INTERVALO MÍNIMO CUMPRIDO!";
            document.getElementById('btn-registrar-exame-2').disabled = true; //false
            updateLog(`⏰ INTERVALO MÍNIMO CUMPRIDO. 2º Exame Clínico autorizado.`);
            return;
        }

        const h = Math.floor(diferencaMs / (1000 * 60 * 60));
        const m = Math.floor((diferencaMs % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diferencaMs % (1000 * 60)) / 1000);
        document.getElementById('intervalo-restante').textContent = `Faltam: ${h}h ${m}m ${s}s`;
    }, 1000);
    
    updateLog(`⏰ Contagem do Intervalo de ${intervaloMinimo}h iniciada.`);
}*/

function finalizarProtocolo() {
    protocolo.exame_complementar.tipo = document.getElementById('e_tipo').value;
    protocolo.exame_complementar.outros_citar = document.getElementById('e_outros').value;
    protocolo.exame_complementar.resultado_ausencia_atividade = document.getElementById('e_resultado').value === 'true';

    const meConfirmada = protocolo.exames_clinicos[0].reflexos_ausentes && 
                         protocolo.teste_apneia.resultado_positivo && 
                         protocolo.exames_clinicos[1].reflexos_ausentes && 
                         protocolo.exame_complementar.resultado_ausencia_atividade;
    
    protocolo.conclusao.confirmada_me = meConfirmada;
    protocolo.conclusao.hora_obito = new Date(); 

    exibirEtapa(7); 

    if (meConfirmada) {
        document.getElementById('status-final').textContent = `✅ MORTE ENCEFÁLICA CONFIRMADA. Hora do Óbito: ${protocolo.conclusao.hora_obito.toLocaleString('pt-BR')}`;
        updateLog("🎉 PROTOCOLO CONCLUÍDO POSITIVAMENTE. ÓBITO ATESTADO.");
    } else {
        document.getElementById('status-final').textContent = `❌ PROTOCOLO INVÁLIDO.`;
        updateLog("⚠️ PROTOCOLO INVÁLIDO.");
    }
    // Gera o relatório resumido como padrão
    gerarRelatorioAntigo();
}

// =========================================================
// 9. Geração de Relatórios (Antigo e Termo)
// =========================================================

function formatarData(date) {
    if (!date || isNaN(date.getTime())) return '__/__/____';
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const a = date.getFullYear();
    return `${d}/${m}/${a}`;
}

function formatarHora(date) {
    if (!date || isNaN(date.getTime())) return '__:__';
    const h = date.getHours().toString().padStart(2, '0');
    const m = date.getMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
}

function marcarOpcao(valorCampo, valorEsperado) {
    return valorCampo === valorEsperado ? '(X)' : '( )';
}

function marcarCheckbox(condicao) {
    return condicao ? '(X) SIM' : '( ) NÃO';
}

/**
 * GERA O RELATÓRIO RESUMIDO (MODELO ANTIGO)
 */
function gerarRelatorioAntigo() {
    const p = protocolo;
    const dataHoraObito = p.conclusao.hora_obito ? p.conclusao.hora_obito.toLocaleString('pt-BR') : "N/A";
    const statusFinal = p.conclusao.confirmada_me ? "ME CONFIRMADA (Óbito Atestado)" : "PROTOCOLO INVÁLIDO/ME NÃO CONFIRMADA";
    
    const relatorio = `
===========================================================
RELATÓRIO RESUMIDO DE PROTOCOLO DE MORTE ENCEFÁLICA
===========================================================
STATUS FINAL: ${statusFinal}
HORA DO ÓBITO: ${dataHoraObito}

--- DADOS DO PACIENTE ---
Nome: ${p.dados_paciente.nome}
Registro Hospitalar: ${p.dados_paciente.registro_hospitalar}
Idade: ${p.dados_paciente.idade_anos} Anos, ${p.dados_paciente.idade_meses} Meses, ${p.dados_paciente.idade_dias} Dias
Causa do Coma: ${p.dados_paciente.causa_coma}

--- PRÉ-REQUISITOS ---
Temperatura: ${p.pre_requisitos.temperatura_corporal} °C (OK: ${p.pre_requisitos.hipotermia_excluida ? 'Sim' : 'Não'})
PA Mínima Atingida: ${p.pre_requisitos.hemodinamica_ok ? 'Sim' : 'Não'}
Drogas Excluídas: ${p.pre_requisitos.drogas_sedativas_excluidas ? 'Sim' : 'Não'}

--- 1º EXAME CLÍNICO ---
Data/Hora: ${formatarData(p.exames_clinicos[0].data_hora)} ${formatarHora(p.exames_clinicos[0].data_hora)}
Médico: ${p.exames_clinicos[0].medico} (CRM: ${p.exames_clinicos[0].crm})
Reflexos de Tronco: ${p.exames_clinicos[0].reflexos_ausentes ? 'Ausentes (Positivo)' : 'Presentes (Negativo)'}

--- TESTE DE APNEIA ---
PaCO₂ Pré/Pós: ${p.teste_apneia.pco2_pre_teste} / ${p.teste_apneia.pco2_pos_teste} mmHg
Resultado: ${p.teste_apneia.resultado_positivo ? 'Positivo (> 55 mmHg)' : 'Negativo/Inconclusivo'}

--- 2º EXAME CLÍNICO ---
Data/Hora: ${formatarData(p.exames_clinicos[1].data_hora)} ${formatarHora(p.exames_clinicos[1].data_hora)}
Médico: ${p.exames_clinicos[1].medico} (CRM: ${p.exames_clinicos[1].crm})
Reflexos de Tronco: ${p.exames_clinicos[1].reflexos_ausentes ? 'Ausentes (Positivo)' : 'Presentes (Negativo)'}

--- EXAME COMPLEMENTAR ---
Tipo: ${p.exame_complementar.tipo.toUpperCase()}
Confirma ME: ${p.exame_complementar.resultado_ausencia_atividade ? 'Sim' : 'Não'}
===========================================================
    `;

    document.getElementById('relatorio-output').textContent = relatorio;
}

/**
 * GERA O RELATÓRIO NO FORMATO DO TERMO CFM (PDF)
 */
function gerarRelatorioTermo() {
    const p = protocolo;
    
    // Dados para os Exames Clínicos
    const e1 = p.exames_clinicos[0];
    const e2 = p.exames_clinicos[1];

    // Exame Complementar (Lista de Opções)
    const examesLista = [
        "angiografia", "cintilografia", "doppler", "monit_pic", "tc_xenonio", 
        "spect", "eeg", "pet", "extracao_o2", "outros"
    ];
    let examesMarcados = '';
    
    examesLista.forEach((key, index) => {
        const nome = document.getElementById('e_tipo').options[index + 1].text.replace(/\d+\.\s/g, '').trim();
        const marcado = p.exame_complementar.tipo === key;

        // Formatação exata do termo: 3 colunas de exames
        if (index % 3 === 0) examesMarcados += '\n';

        examesMarcados += `[${marcado ? 'X' : ' '}] ${nome.padEnd(30, ' ')}`;
    });
    
    // Conclusão da Apneia: Se o teste foi feito e os reflexos estavam ausentes no 1º exame.
    const apneiaPositiva = e1.reflexos_ausentes && p.teste_apneia.realizado && p.teste_apneia.resultado_positivo;

    const relatorioTermo = `
HOSPITAL: ${p.dados_paciente.hospital.padEnd(80, '_')}
___________________________________________________________________________________________________________

NOME: ${p.dados_paciente.nome.padEnd(100, '_')}
PAI: ${p.dados_paciente.pai.padEnd(100, '_')}
MÃE: ${p.dados_paciente.mae.padEnd(100, '_')}

IDADE: ${p.dados_paciente.idade_anos.toString().padEnd(8, '_')} ANOS ${p.dados_paciente.idade_meses.toString().padEnd(8, '_')} MESES ${p.dados_paciente.idade_dias.toString().padEnd(8, '_')} DIAS
DATA DE NASCIMENTO: ${formatarData(p.dados_paciente.data_nascimento)}
SEXO: ${marcarOpcao(p.dados_paciente.sexo, 'M')} M ${marcarOpcao(p.dados_paciente.sexo, 'F')} F
RAÇA: ${marcarOpcao(p.dados_paciente.raca, 'A')} A ${marcarOpcao(p.dados_paciente.raca, 'B')} B ${marcarOpcao(p.dados_paciente.raca, 'N')} N
Registro Hospitalar: ${p.dados_paciente.registro_hospitalar.padEnd(20, '_')}

PROTOCOLO PARA DIAGNÓSTICO DE
MORTE ENCEFÁLICA
TERMO DE DECLARAÇÃO DE MORTE ENCEFÁLICA
(Res. CFM nº 1.480 de 08/08/97)

A. CAUSA DO COMA
A. 1. - Causa do Coma: ${p.dados_paciente.causa_coma.padEnd(70, '_')}
A. 2. - Causas do coma que devem ser excluídas durante o exame:
a) Hipotermia:                                   ${marcarOpcao(!p.pre_requisitos.hipotermia_excluida, true)} SIM   ${marcarOpcao(p.pre_requisitos.hipotermia_excluida, true)} NÃO
b) Uso de drogas depressoras do Sistema Nervoso Central: ${marcarOpcao(!p.pre_requisitos.drogas_sedativas_excluidas, true)} SIM   ${marcarOpcao(p.pre_requisitos.drogas_sedativas_excluidas, true)} NÃO
Se a resposta for SIM a qualquer um dos itens, interrompe-se o protocolo.

B. EXAME NEUROLÓGICO - Atenção: Verificar o intervalo mínimo exigível entre as avaliaçoes clínicas, constantes na tabela abaixo:
___________________________________________________________________________________________________________
IDADE                             | INTERVALO
7 dias a 2 meses incompletos      | 48 Horas
2 meses a 1 ano incompleto        | 24 Horas
1 ano a 2 anos incompletos        | 12 Horas
Acima de 2 anos                   | 06 Horas
___________________________________________________________________________________________________________

Elementos do exame neurológico - Ao realizar o exame, assinalar a opção SIM ou NÃO, obrigatoriamente, para todos os itens.
| Resultados             | 1º Exame                      | 2º Exame
|--------------------------------|-------------------------------|-------------------------------
| Coma aperceptivo               | ${marcarCheckbox(e1.reflexos.aperceptivo)}     | ${marcarCheckbox(e2.reflexos.aperceptivo)}
| Pupilas fixas e arreativas     | ${marcarCheckbox(e1.reflexos.pupilar)}     | ${marcarCheckbox(e2.reflexos.pupilar)}
| Ausência córneo-palpebral      | ${marcarCheckbox(e1.reflexos.corneo)}     | ${marcarCheckbox(e2.reflexos.corneo)}
| Ausência de reflexos oculocefálicos| ${marcarCheckbox(e1.reflexos.oculocefalico)}| ${marcarCheckbox(e2.reflexos.oculocefalico)}
| Ausência de respostas às provas calóricas| ${marcarCheckbox(e1.reflexos.vestibulo_calorico)}| ${marcarCheckbox(e2.reflexos.vestibulo_calorico)}
| Ausência de Reflexos de tosse  | ${marcarCheckbox(e1.reflexos.tosse)}     | ${marcarCheckbox(e2.reflexos.tosse)}
| Apnéia                         | ${marcarCheckbox(apneiaPositiva)} | ${marcarCheckbox(apneiaPositiva)} 
|--------------------------------|-------------------------------|-------------------------------
Gasometrias                  | Pré Teste                     | Pós Teste
| PO2 ${p.teste_apneia.po2_pre_teste.toString().padEnd(5, '_')} PCO2 ${p.teste_apneia.pco2_pre_teste.toString().padEnd(6, '_')} | PO2 ${p.teste_apneia.po2_pos_teste.toString().padEnd(5, '_')} PCO2 ${p.teste_apneia.pco2_pos_teste.toString().padEnd(6, '_')} 

A PCO₂ pós teste tem que ser > ou = a 55mmHg. Na impossibilidade de realização de Gasometria, considera-se o registro, na evolução médica, da observação de 10 min de apnéia.

C. ASSINATURAS DOS EXAMES CLÍNICOS - Os exames devem ser realizados por profissionais diferentes que não poderão ser integrantes de equipe de remoção e transplante.
1. PRIMEIRO EXAME                                     2. SEGUNDO EXAME
DATA: ${formatarData(e1.data_hora)} HORA: ${formatarHora(e1.data_hora)}          DATA: ${formatarData(e2.data_hora)} HORA: ${formatarHora(e2.data_hora)}
NOME DO MÉDICO: ${e1.medico.padEnd(30, '_')}              NOME DO MÉDICO: ${e2.medico.padEnd(30, '_')}
CRM: ${e1.crm.padEnd(10, '_')}                                      CRM: ${e2.crm.padEnd(10, '_')}
ASSINATURA:_________________________________         ASSINATURA:_________________________________

D. EXAME COMPLEMENTAR - Indicar o exame complementar e anexar laudo com identificação do médico responsável.
${examesMarcados}
10. Outros (Citar): ${p.exame_complementar.outros_citar.padEnd(20, '_')}
    `;

    document.getElementById('relatorio-output').textContent = relatorioTermo;
}