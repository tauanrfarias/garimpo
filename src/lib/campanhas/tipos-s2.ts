export type Evidencia={campo:string,valor:string,fonte:string,url:string,data:string,confianca:number,status:'VALIDADO'|'PENDENTE'|'DIVERGENTE'}
export type Analise={diagnostico:string,oportunidades:string[],diferenciais:string[],argumentos:string[],objecoes:string[],visual:string,briefing:string,consumo:{agente:string,tokens:number,centavos:number}[]}
export type PesquisaS2={evidencias:Evidencia[],analise:Analise,anterior:number,alterados:string[],reutilizado:boolean,data:string}
export type EstadoS2={id:string,status:string,total:number,feitos:number,erros:string[],tokens:number,centavos:number,execucaoId:string|null}
