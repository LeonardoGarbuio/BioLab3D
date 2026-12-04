import type { StationId } from './content'

type Question = {
  prompt: string
  choices: [string, string, string]
  correct: number
  feedback: string
}

type Learning = {
  objective: string
  hint: string
  source: string
  questions: [Question, Question]
}

export const practicalLearning: Record<StationId, Learning> = {
  morfologia: {
    objective: 'Distinguir os nós e gemas de um rizoma e testar se a presença de uma gema explica a brotação.',
    hint: 'Corte em movimento contínuo entre as marcas. Registre a previsão e mantenha a umidade igual nos vasos.',
    source: 'NCERT · Biologia, classe XI · Modificações do caule',
    questions: [
      { prompt: 'Qual observação sustenta que o gengibre é um caule modificado?',
        choices: ['Cresce no solo', 'Tem nós e gemas', 'Armazena reservas'], correct: 1,
        feedback: 'Nós e gemas são caracteres caulinares. Raízes também podem ficar no solo e armazenar reservas.' },
      { prompt: 'Você quer repetir a prática para testar a gema. O que deve mudar entre os vasos?',
        choices: ['Só a presença de gema', 'A gema e a água', 'A água e a luz'], correct: 0,
        feedback: 'Controle luz, umidade e tamanho dos fragmentos. Faça réplicas para não depender de um único par.' },
    ],
  },
  anatomia: {
    objective: 'Preparar cortes comparáveis e reconhecer o padrão vascular de dois caules sem etiqueta.',
    hint: 'Arraste a lâmina de cima a baixo. Use corante na medida, focalize em baixo aumento e examine os feixes.',
    source: 'University of Wisconsin · Botany 130 · Cortes de caule',
    questions: [
      { prompt: 'Uma terceira lâmina tem feixes em anel. Com qual corte da bancada ela se parece?',
        choices: ['A · milho', 'Ambos os cortes', 'B · girassol'], correct: 2,
        feedback: 'Neste conjunto, B tem feixes em anel e A tem feixes dispersos. O padrão ajuda a comparar os cortes.' },
      { prompt: 'Você vê faixas alongadas no lugar de feixes em perfil. Qual é o melhor próximo passo?',
        choices: ['Fazer corte transversal', 'Aumentar o corante', 'Identificar pela cor'], correct: 0,
        feedback: 'Refaça um corte perpendicular ao eixo. O plano do corte muda a aparência das estruturas.' },
    ],
  },
  fisiologia: {
    objective: 'Usar discos foliares para comparar o acúmulo de oxigênio sob luz e escuro, com um controle.',
    hint: 'Perfure longe da nervura. Após o vácuo, confirme que os discos afundaram e mantenha iguais as soluções.',
    source: 'College Board · AP Biology Investigative Labs · Photosynthesis',
    questions: [
      { prompt: 'Por que os discos precisam afundar antes de o ensaio começar?',
        choices: ['Para bloquear a luz', 'Para retirar o ar inicial', 'Para medir a clorofila'], correct: 1,
        feedback: 'A infiltração substitui o ar inicial por solução. Assim, a flutuação posterior ajuda a acompanhar o acúmulo de gás.' },
      { prompt: 'Você quer testar a disponibilidade de bicarbonato. O que muda no novo ensaio?',
        choices: ['Só a iluminação', 'A luz e a solução', 'Só o bicarbonato'], correct: 2,
        feedback: 'Mantenha a luz igual e compare soluções com e sem bicarbonato. A flutuação é uma medida indireta da fotossíntese líquida.' },
    ],
  },
  crescimento: {
    objective: 'Usar três condições para separar o efeito do bloqueio de luz do simples contato de um capuz com a planta.',
    hint: 'Monte um capuz opaco, um transparente e uma planta descoberta. Ilumine de lado e meça cada uma.',
    source: 'Uttarakhand Open University · Laboratório de Botânica · Fototropismo',
    questions: [
      { prompt: 'Por que usar um capuz transparente além de manter uma planta descoberta?',
        choices: ['Controlar o efeito do capuz', 'Aquecer mais a ponta', 'Bloquear luz e ar'], correct: 0,
        feedback: 'O transparente cobre a ponta sem bloquear a luz. Ele ajuda a separar o efeito da cobertura do efeito da sombra.' },
      { prompt: 'Se a lâmpada for para o outro lado, para onde tende a curvar uma plântula descoberta?',
        choices: ['Sempre à direita', 'Para a lâmpada', 'Para longe da luz'], correct: 1,
        feedback: 'A direção depende do estímulo. O crescimento desigual do caule curva a plântula na direção da luz.' },
    ],
  },
  reproducao: {
    objective: 'Dissecar uma flor, distinguir pétalas e estames e usar um corte para contar as câmaras do ovário.',
    hint: 'Use a pinça nas pontas das peças. Ao expor o ovário, passe a lâmina de um lado ao outro.',
    source: 'San Diego State University · Plant Systematics · Floral dissection',
    questions: [
      { prompt: 'Qual peça da flor você examina para encontrar o pólen?',
        choices: ['A pétala', 'A parede do ovário', 'A antera'], correct: 2,
        feedback: 'A antera é a parte do estame que produz pólen. Os óvulos ficam no ovário.' },
      { prompt: 'Um corte mostra dois lóculos. O que precisa ser observado para contar os óvulos?',
        choices: ['Conte os estames', 'Examine dentro dos lóculos', 'Use o número de pétalas'], correct: 1,
        feedback: 'Lóculos são câmaras. Cada câmara pode conter um ou mais óvulos, então as duas contagens medem coisas diferentes.' },
    ],
  },
  sistematica: {
    objective: 'Identificar exsicatas por caracteres observáveis e reconhecer quando o material não basta para concluir.',
    hint: 'Use a lupa nas folhas e na flor. Registre a disposição das folhas e a simetria antes de usar a chave.',
    source: 'San Diego State University · Plant Systematics · Dichotomous keys',
    questions: [
      { prompt: 'Uma amostra tem folhas alternas, mas chegou sem flor. Até onde a chave local permite ir?',
        choices: ['Restam duas famílias', 'É Fabaceae', 'É Lamiaceae'], correct: 0,
        feedback: 'Nesta coleção, folhas alternas deixam Solanaceae e Fabaceae como possibilidades. Falta observar a corola.' },
      { prompt: 'Que material ajudaria a confirmar a identificação dessa amostra?',
        choices: ['Uma folha isolada', 'Mais terra do vaso', 'Um ramo com flor'], correct: 2,
        feedback: 'Um ramo com flor preserva a posição das folhas e permite verificar a simetria floral na mesma amostra.' },
    ],
  },
  paleobotanica: {
    objective: 'Classificar e contar grãos em duas profundidades e usar as proporções como evidência sobre a vegetação.',
    hint: 'Selecione a camada pedida. Compare cada grão com os padrões e mantenha as duas contagens separadas.',
    source: 'Illinois State Museum · Pollen Analysis Activity',
    questions: [
      { prompt: 'Se as lâminas tivessem quantidades totais diferentes, o que seria mais adequado comparar?',
        choices: ['Total de grãos', 'Proporção por tipo', 'Espessura do vidro'], correct: 1,
        feedback: 'A proporção usa o total de cada lâmina como denominador e permite comparar amostras de tamanhos diferentes.' },
      { prompt: 'O aumento de pólen de gramíneas prova que houve uma seca?',
        choices: ['Sim, sempre', 'Sim, pela profundidade', 'A hipótese pede mais indícios'], correct: 2,
        feedback: 'O pólen apoia uma mudança de vegetação. Produção, transporte e preservação também mudam o registro.' },
    ],
  },
  ecologia: {
    objective: 'Estimar a densidade de plântulas com réplicas de áreas iguais e distinguir amostra de população.',
    hint: 'Siga os pontos sorteados. Conte uma vez cada indivíduo enraizado dentro da moldura e exclua as árvores adultas.',
    source: 'Western Washington University · Forest Ecology · Quadrat Sampling',
    questions: [
      { prompt: 'Um quadrante de 2 m² tem 6 plântulas. Qual é a densidade por metro quadrado?',
        choices: ['3 por m²', '6 por m²', '12 por m²'], correct: 0,
        feedback: 'Divida a contagem pela área amostrada. Assim você pode comparar quadrantes de tamanhos diferentes.' },
      { prompt: 'Como reduzir o viés ao estimar a densidade em toda a área?',
        choices: ['Só contar perto da trilha', 'Sortear mais quadrantes', 'Escolher os mais verdes'], correct: 1,
        feedback: 'Distribua as réplicas sem escolher pela vegetação que você já viu e mantenha a mesma regra de contagem.' },
    ],
  },
}
