export function computeMarkdownInsertion(
  element: HTMLTextAreaElement,
  currentValue: string,
  startSymbol: string,
  endSymbol?: string,
): { nextValue: string; cursorStart: number; cursorEnd: number } {
  const closing = endSymbol ?? startSymbol;
  const start = element.selectionStart ?? currentValue.length;
  const end = element.selectionEnd ?? currentValue.length;
  const selectedText = currentValue.slice(start, end);

  const nextValue =
    currentValue.slice(0, start) +
    startSymbol +
    selectedText +
    closing +
    currentValue.slice(end);

  const cursorPos =
    selectedText.length > 0
      ? start + startSymbol.length + selectedText.length + closing.length
      : start + startSymbol.length;

  return {
    nextValue,
    cursorStart: cursorPos,
    cursorEnd: cursorPos,
  };
}
