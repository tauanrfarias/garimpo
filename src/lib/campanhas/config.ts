export const campanha = {
  id: "campinas-sp", city:"Campinas", state:"SP", country:"BR", timezone:"America/Sao_Paulo",
  qualifiedLeadTarget:20, minCommercialScore:75, maxRawCandidates:500,
  reuseExistingData:true, automaticCityExpansion:false, coleta:"2026-12-21",
  includedMonthlyChanges:1,
  // A série numérica identifica os arquivos originais, não a prioridade.
  arquivos:["moveis","esquadrias","ar","implantes","estetica","solar","arquitetura","reformas","piscinas","importados"]
}
export const pesos = {
  digital:{NO_WEBSITE:30,BROKEN_WEBSITE:28,SOCIAL_ONLY:27,LINK_AGGREGATOR:24,OUTDATED_WEBSITE:20,LOW_CONVERSION_WEBSITE:15,GOOD_WEBSITE:0,UNKNOWN:0},
  ticket:{alto:20,medioAlto:15,medio:10,baixo:5},
  nota:[[4.8,15],[4.5,12],[4.2,8],[4,5]],
  volume:[[100,10],[50,8],[20,6],[10,4],[1,2]],
  contato:{whatsapp:15,telefone:10,email:5},
  atividade:[[30,10],[90,7],[180,4]],
  faixas:[[90,"DIAMOND"],[80,"GOLD"],[75,"SILVER"],[60,"NURTURING"],[0,"LOW_PRIORITY"]] as const
}
function publico(id:string,nome:string,categoria:string,termo:string,prioridade:number,ticket:keyof typeof pesos.ticket,dor:string,beneficio:string,visual:string,estrategia:string){
  return {id,nome,categoria,termos:[nome,termo],sinonimos:[termo],prioridade,ticket,dor,beneficio,visual,estrategia,ativo:true}
}
export const segmentos = [
 publico("estetica","Estética avançada","Beleza","clínica de estética avançada",1,"alto","Procedimentos dispersos","Organizar serviços e agendamentos","Editorial suave","Convidar para avaliação"),
 publico("implantes","Implantodontia","Saúde","implante dentário",1,"alto","Dúvidas sobre etapas","Explicar a primeira consulta","Clínico","Orientar sem prometer resultados"),
 publico("odonto","Clínicas odontológicas","Saúde","dentista",1,"medioAlto","Especialidades pouco visíveis","Facilitar escolha da consulta","Claro","Apresentar especialidades"),
 publico("solar","Energia solar","Energia","painéis fotovoltaicos",1,"alto","Orçamentos sem dados","Qualificar pedidos pelo consumo","Técnico","Solicitar estimativa de consumo"),
 publico("moveis","Móveis planejados","Casa","marcenaria móveis planejados",1,"alto","Portfólio disperso","Agrupar projetos por ambiente","Madeira e textura","Pedir medidas do ambiente"),
 publico("piscinas","Construção de piscinas","Obras","piscineiro",1,"alto","Pedidos sem medidas","Separar projetos por espaço","Fotográfico","Consultar dimensões"),
 publico("esquadrias","Esquadrias de alumínio","Obras","janelas de alumínio",1,"alto","Cotações incompletas","Listar modelos e acabamentos","Industrial","Pedir vãos e medidas"),
 publico("arquitetura","Arquitetura","Projetos","arquitetura e design de interiores",2,"alto","Difícil comparar projetos","Exibir portfólio por uso","Minimalista","Perguntar sobre terreno"),
 publico("interiores","Design de interiores","Projetos","designer de interiores",2,"medioAlto","Estilo pouco claro","Exibir ambientes","Editorial","Explorar referências"),
 publico("construcao","Construtoras","Obras","construção civil",2,"alto","Escopo indefinido","Organizar etapas da obra","Estrutural","Perguntar metragem"),
 publico("reformas","Reformas de alto padrão","Obras","construtora reformas de alto padrão",2,"alto","Dúvidas de escopo","Triar projetos por ambiente","Arquitetônico","Entender extensão da obra"),
 publico("ar","Climatização comercial","Instalação","instalação de ar condicionado comercial",2,"alto","Pedidos sem contexto","Separar instalação e manutenção por local","Técnico azul","Pedir tipo de imóvel e área"),
 publico("importados","Oficinas de importados","Automotivo","oficina especializada carros importados",2,"alto","Veículos fora do perfil","Triar orçamentos por marca e modelo","Grafite técnico","Perguntar modelo e serviço"),
 publico("automacao","Automação residencial","Casa","casa inteligente",2,"alto","Soluções abstratas","Mostrar usos por cômodo","Tecnológico","Explorar rotinas"),
 publico("impermeabilizacao","Impermeabilização","Obras","tratamento de infiltrações",2,"medioAlto","Local do dano incerto","Estruturar pedido de vistoria","Técnico","Perguntar ponto afetado"),
 publico("aquecimento","Aquecimento solar","Energia","aquecedor solar",2,"alto","Dimensionamento incerto","Qualificar instalação","Solar","Pedir tipo de uso"),
 publico("fisio","Fisioterapia","Saúde","fisioterapeuta",3,"medio","Dúvidas de modalidade","Orientar marcação","Acolhedor","Explicar atendimento"),
 publico("nutri","Nutrição","Saúde","nutricionista",3,"medio","Consulta pouco explicada","Facilitar agendamento","Natural","Apresentar modalidades"),
 publico("psico","Psicologia","Saúde","psicólogo",3,"medio","Dúvidas de formato","Explicar modalidades de consulta","Sereno","Priorizar privacidade"),
 publico("vet","Clínicas veterinárias","Saúde animal","veterinário",3,"medioAlto","Dificuldade de localização","Destacar acesso e serviços","Afetivo","Orientar contato"),
 publico("escolas","Escolas de idiomas","Educação","curso de inglês",3,"medio","Turmas difíceis de comparar","Organizar níveis","Colorido","Perguntar objetivo"),
 publico("residencial","Climatização residencial","Instalação","ar condicionado residencial",3,"medio","Medidas ausentes","Qualificar instalação por cômodo","Leve","Pedir dimensões")
]
export type Segmento = typeof segmentos[number]

