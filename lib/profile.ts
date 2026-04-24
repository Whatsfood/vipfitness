export const objectiveOptions = [
  {
    value: "emagrecer",
    emoji: "🏃",
    title: "Emagrecer",
    description: "Perder gordura e definir o corpo",
  },
  {
    value: "ganhar massa",
    emoji: "🏋️‍♂️",
    title: "Ganhar massa",
    description: "Aumentar massa muscular e forca",
  },
  {
    value: "condicionamento",
    emoji: "🤸",
    title: "Condicionamento",
    description: "Melhorar resistencia e saude geral",
  },
] as const;

export const levelOptions = [
  {
    value: "iniciante",
    emoji: "🟢",
    title: "Iniciante",
    description: "Comecei ha pouco tempo ou estou voltando",
  },
  {
    value: "intermediario",
    emoji: "🟡",
    title: "Intermediario",
    description: "Treino ha alguns meses com regularidade",
  },
  {
    value: "avancado",
    emoji: "🔴",
    title: "Avancado",
    description: "Treino ha anos e quero intensificar",
  },
] as const;

export type ProfileObjective = (typeof objectiveOptions)[number]["value"];
export type ProfileLevel = (typeof levelOptions)[number]["value"];

export function getObjectiveOption(value: string | null | undefined) {
  return objectiveOptions.find((option) => option.value === value);
}

export function getLevelOption(value: string | null | undefined) {
  return levelOptions.find((option) => option.value === value);
}
