export function showChoiceLabel(choiceList, choiceId) {
  const loadedIndex = choiceList.findIndex(([code]) => code === choiceId);
  return choiceList[loadedIndex][1];
}
