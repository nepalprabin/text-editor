import React, { useEffect, useRef, useState } from "react";

interface WordInfo {
  word: string;
  start: number;
  end: number;
}

export default function TextEditor() {
  const [text, setText] = useState<string>(
    "Technology keeps reshaping how we live, work, and communicate. From artificial intelligence to cloud computing, new tools continue to blur the line between imagination and reality. What once took days can now happen in seconds, and the pace of innovation shows no sign of slowing down."
  );
  const [selectedWord, setSelectedWord] = useState<WordInfo | null>(null);
  const [scrollOffsets, setScrollOffsets] = useState({ top: 0, left: 0 });

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const caretPositionRef = useRef<number | null>(null);

  // --- Helpers ---
  const getWordAtPosition = (txt: string, rawPosition: number): WordInfo | null => {
    if (!txt.length) return null;

    const clampPosition = Math.max(0, Math.min(rawPosition, txt.length));
    const isSeparator = (i: number) => {
      const ch = txt[i];
      return ch == null || /\s/.test(ch);
    };

    let start = clampPosition;
    let end = clampPosition;

    if (isSeparator(clampPosition) && clampPosition > 0) {
      start = clampPosition - 1;
      end = clampPosition - 1;
    }

    while (start > 0 && !isSeparator(start - 1)) start -= 1;
    while (end < txt.length && !isSeparator(end)) end += 1;

    if (start === end) return null;
    const slice = txt.slice(start, end);
    if (!slice.trim()) return null;

    return { word: slice, start, end };
  };

  const handleTextClick = (e: React.MouseEvent<HTMLTextAreaElement>) => {
    const target = e.currentTarget;
    const cursorPosition = target.selectionStart;
    caretPositionRef.current = cursorPosition;

    const wordInfo = getWordAtPosition(text, cursorPosition);
    setSelectedWord(wordInfo ?? null);

    requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta || caretPositionRef.current == null) return;
      ta.setSelectionRange(caretPositionRef.current, caretPositionRef.current);
      
      // Update caret color - bright green inside highlight
      const isInHighlight = wordInfo && caretPositionRef.current >= wordInfo.start && caretPositionRef.current <= wordInfo.end;
      ta.style.caretColor = isInHighlight ? "#ffffff" : "#000000";
      
      ta.focus();
    });
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    const cursorPosition = e.target.selectionStart;
    caretPositionRef.current = cursorPosition;
    setText(newText);

    // Update selected word based on new caret position
    if (selectedWord) {
      const wordInfo = getWordAtPosition(newText, cursorPosition);
      setSelectedWord(wordInfo ?? null);
    }
  };

  const handleKeyDown = (_e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // No-op for now (you can add custom key behaviors here)
  };

  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const t = e.currentTarget;
    setScrollOffsets({ top: t.scrollTop, left: t.scrollLeft });
  };

  const handleSelect = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const t = e.currentTarget;
    caretPositionRef.current = t.selectionStart;
    
    // Update caret color when cursor moves - bright green inside highlight
    const isInHighlight = selectedWord && t.selectionStart >= selectedWord.start && t.selectionStart <= selectedWord.end;
    t.style.caretColor = isInHighlight ? "#ffffff" : "#000000";
  };

  // Restore caret after text/selection updates and update caret color
  useEffect(() => {
    if (caretPositionRef.current == null) return;
    const ta = textareaRef.current;
    if (!ta) return;
    const pos = caretPositionRef.current;

    requestAnimationFrame(() => {
      ta.setSelectionRange(pos, pos);
      
      // Update caret color based on whether cursor is in highlighted word
      const isInHighlight = selectedWord && pos >= selectedWord.start && pos <= selectedWord.end;
      ta.style.caretColor = isInHighlight ? "#ffffff" : "#000000";
      
      ta.focus();
    });
  }, [text, selectedWord]);

  // Render full text in overlay; only the selected span has background color.
  const renderOverlay = (): React.ReactNode => {
    if (!selectedWord) {
      // When no selection, show all text normally
      return <span className="text-slate-900">{text}</span>;
    }
    return (
      <>
        <span className="text-slate-900">{text.slice(0, selectedWord.start)}</span>
        <span className="text-white" style={{ backgroundColor: "#5614EB" }}>
          {text.slice(selectedWord.start, selectedWord.end)}
        </span>
        <span className="text-slate-900">{text.slice(selectedWord.end)}</span>
      </>
    );
  };

  return (
    <div className="min-h-screen bg-white px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-4xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
          <h1 className="text-3xl font-semibold text-slate-900">Text Editor</h1>
          <p className="mt-2 max-w-2xl text-base text-slate-500">
            Click any word to highlight it.
          </p>

          <div className="relative mt-8 font-sans text-lg leading-8">
            {/* Highlight overlay that mirrors the textarea exactly */}
            <div
              className="absolute inset-0 pointer-events-none overflow-hidden"
              style={{
                // Match the textarea's content box
                boxSizing: "border-box",
                padding: "1.5rem", // px-6 py-6
                border: "none",
                // Inherit exact text metrics for identical wrapping
                fontFamily: "inherit",
                fontSize: "inherit",
                lineHeight: "inherit",
                letterSpacing: "inherit",
                // Wrapping rules
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                overflowWrap: "break-word",
                // Sync with textarea scroll
                transform: `translate(${-scrollOffsets.left}px, ${-scrollOffsets.top}px)`,
                zIndex: 0,
              }}
            >
              {renderOverlay()}
            </div>

            {/* Actual textarea: text hidden, caret visible */}
            <textarea
              ref={textareaRef}
              value={text}
              onChange={handleTextChange}
              onClick={handleTextClick}
              onKeyDown={handleKeyDown}
              onScroll={handleScroll}
              onSelect={handleSelect}
              className="relative h-64 w-full resize-none rounded-2xl border border-slate-200 bg-transparent px-6 py-6 shadow-inner focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Start typing or click on words to select them..."
              style={{
                // Hide glyphs; overlay renders text. Keep caret visible.
                color: "transparent",
                caretColor: "#000000",
                // Mirror metrics & wrapping
                fontFamily: "inherit",
                fontSize: "inherit",
                lineHeight: "inherit",
                letterSpacing: "inherit",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                overflowWrap: "break-word",
                // Match box model
                boxSizing: "border-box",
                zIndex: 1,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}