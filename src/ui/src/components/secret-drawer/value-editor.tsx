import { useEffect, useRef, useState } from "react";
import { Textarea } from "@heroui/react";
import { ShieldAlert, Variable } from "lucide-react";
import { Listbox, ListboxItem } from "@heroui/react";

interface ValueEditorProps {
  value: string;
  onChange: (value: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  availableSecrets?: string[];
}

export function ValueEditor({
  value,
  onChange,
  onFocus,
  onBlur,
  availableSecrets = [],
}: ValueEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const textareaWrapperRef = useRef<HTMLDivElement>(null);
  const [editorHeight, setEditorHeight] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [cursorPosition, setCursorPosition] = useState<number | null>(null);

  const suggestions = availableSecrets;

  useEffect(() => {
    if (!editorRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setEditorHeight(entry.contentRect.height);
      }
    });
    observer.observe(editorRef.current);
    return () => observer.disconnect();
  }, []);

  // Sync scroll between textarea and line numbers
  useEffect(() => {
    const textareaWrapper = textareaWrapperRef.current;
    const lineNumbers = lineNumbersRef.current;

    if (!textareaWrapper || !lineNumbers) return;

    const handleScroll = (e: Event) => {
      const target = e.target as HTMLElement;
      if (lineNumbers && target.scrollTop !== undefined) {
        lineNumbers.scrollTop = target.scrollTop;
      }
    };

    // Find the actual scrollable textarea element
    const textarea = textareaWrapper.querySelector("textarea");
    if (textarea) {
      textarea.addEventListener("scroll", handleScroll);
      return () => textarea.removeEventListener("scroll", handleScroll);
    }
  }, [value]);

  // Helper to detect if cursor is inside a ${...} block
  const detectContext = (
    currentValue: string,
    pos: number,
  ): { inside: boolean; start: number; content: string } | null => {
    // Search backwards for ${ (taking escaping into account)
    let checkPos = pos - 2;
    let foundStart = -1;

    // Limit lookback
    while (checkPos >= 0) {
      if (currentValue.substring(checkPos, checkPos + 2) === "${") {
        // Check escaping
        const prefix = currentValue.substring(0, checkPos);
        const match = prefix.match(/\\+$/);
        const backslashes = match ? match[0].length : 0;
        if (backslashes % 2 === 0) {
          foundStart = checkPos;
          break;
        }
      }
      checkPos--;
    }

    if (foundStart !== -1) {
      // Check if there is a closing brace between the start and the cursor.
      // If so, the cursor is outside (after) that block.
      const intermediateClose = currentValue
        .substring(foundStart + 2, pos)
        .indexOf("}");
      if (intermediateClose !== -1) {
        // We found a close brace before cursor.
        // Example: ${KEY}| cursor is here.
        // or ${KEY} | cursor is here.
        return null;
      }

      // Find closing brace after cursor (for content extraction)
      // We search forward from pos
      const closingIndex = currentValue.indexOf("}", pos);

      if (closingIndex !== -1) {
        return {
          inside: true,
          start: foundStart,
          content: currentValue.substring(foundStart + 2, closingIndex),
        };
      } else {
        // No closing brace yet? (Unclosed block)
        return {
          inside: true,
          start: foundStart,
          content: currentValue.substring(foundStart + 2, pos), // until cursor?
        };
      }
    }
    return null;
  };

  const handleCursorChange = (
    e: React.SyntheticEvent<HTMLInputElement, Event>,
  ) => {
    const textarea = e.currentTarget;
    const pos = textarea.selectionStart;
    setCursorPosition(pos);

    // Context Detection for Auto-Hide/Show
    const ctx = detectContext(value, pos!);

    if (ctx && ctx.inside) {
      // inside ${...}
      setTriggerIndex(ctx.start);

      if (e.type === "click" || e.type === "focus") {
        // Explicit navigation.
        // If empty -> Show.
        // If filled -> Hide (unless empty).
        if (ctx.content.length > 0) {
          setShowSuggestions(false);
        } else {
          setShowSuggestions(true);
        }
      } else if (e.type === "keyup") {
        const keyEvent = e as unknown as React.KeyboardEvent;
        const key = keyEvent.key;

        // If typing characters or deleting/backspacing -> Show
        // This enables "Edit to show" behavior (IDE like)
        if (
          key &&
          (key.length === 1 || key === "Backspace" || key === "Delete")
        ) {
          setShowSuggestions(true);
        } else if (ctx.content.length === 0) {
          // Navigating into empty -> Show
          setShowSuggestions(true);
        }
      } else {
        // strictly onSelect (mouse drag etc) - Default to hide if filled?
        // or keep state? Keep state is safest.
        if (ctx.content.length === 0) {
          setShowSuggestions(true);
        }
      }
    } else {
      // Outside context
      setShowSuggestions(false);
      setTriggerIndex(null);
    }
  };

  const [triggerIndex, setTriggerIndex] = useState<number | null>(null);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Escaping Check for '$' trigger
    if (e.key === "$") {
      const textarea = e.target as HTMLTextAreaElement;
      const start = textarea.selectionStart;

      const textBefore = value.substring(0, start);
      const match = textBefore.match(/\\+$/);
      const backslashCount = match ? match[0].length : 0;

      if (backslashCount % 2 === 1) return;

      if (!showSuggestions) {
        e.preventDefault();
        const end = textarea.selectionEnd;
        const newValue =
          value.substring(0, start) + "${}" + value.substring(end);

        onChange(newValue);
        setTriggerIndex(start);

        requestAnimationFrame(() => {
          textarea.setSelectionRange(start + 2, start + 2);
          setCursorPosition(start + 2);
          setShowSuggestions(true);
        });
        return;
      }
    }

    // Global Strict Reference Enforcement (Always active if inside ${})
    const textarea = e.target as HTMLTextAreaElement;
    const start = textarea.selectionStart;

    // Check context efficiently
    // We can reuse detectContext but we need to pass current value.
    // Optimization: Only run if e.key is a printable char

    // Allow navigation/control keys
    if (
      [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Backspace",
        "Delete",
        "Tab",
        "Enter",
        "Escape",
      ].includes(e.key) ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.key.length > 1
    ) {
      if (e.key === "Escape" && showSuggestions) {
        setShowSuggestions(false);
        setTriggerIndex(null);
        e.preventDefault(); // Prevent bubbling if needed
      }
      return;
    }

    const ctx = detectContext(value, start);
    if (ctx && ctx.inside) {
      // We are inside a reference block.
      // Enforce strict validity.

      const contentStart = ctx.start + 2;
      // The cursor is at `start`.
      // `ctx.content` is the WHOLE content of the block `${CONTENT}`.
      // But `ctx.content` assumes we parsed correctly.

      // We need to simulate the NEW content after key press.
      // `start` is absolute index. `contentStart` is absolute.
      // Relative cursor in content: start - contentStart.

      const relativeCursor = start - contentStart;
      const currentContent = ctx.content; // This might be "KEY}" if check found closing brace, but detectContext strips brace.

      // Construct new content
      const beforeCursor = currentContent.substring(0, relativeCursor);
      const afterCursor = currentContent.substring(relativeCursor);
      const newKeyChar = e.key;

      const nextContent = beforeCursor + newKeyChar + afterCursor;

      // Special Case: Closing Brace `}`
      if (newKeyChar === "}") {
        // Check if `beforeCursor + afterCursor` (current content) is a VALID COMPLETE KEY.
        // i.e. we are closing the reference.
        // If `nextContent` includes `}` that's invalid inside usually, but here `}` means we are typing the brace.
        // This logic block handles the *keypress*.
        // If user types `}`, they are trying to close.
        // This is allowed ONLY if `currentContent` (what is inside) is a valid secret key.

        const isValidSecret = availableSecrets.includes(currentContent);
        if (!isValidSecret) {
          e.preventDefault();
          // feedback?
          return;
        }
        // Allow typing `}` (which effectively closes it visually/logically outside)
        // detectContext logic handles `}` as delimiter, so finding it means we are good.
        // Although standard behavior wraps `}` around.
        return;
      }

      // Normal Char: Must result in a valid PREFIX of at least one secret.
      const isValidPrefix = availableSecrets.some((secret) =>
        secret.startsWith(nextContent),
      );

      if (!isValidPrefix) {
        e.preventDefault();
        return;
      }

      // If valid, we allow it.
      // Should we ensure popup is open if we are typing?
      if (!showSuggestions) {
        setShowSuggestions(true);
        setTriggerIndex(ctx.start);
      }
    }
  };

  // Improved suggestion closure
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (editorRef.current && !editorRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
        setTriggerIndex(null);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const insertSecret = (secretKey: string) => {
    if (cursorPosition === null || triggerIndex === null) return;

    // We know where the trigger '$' started: triggerIndex
    // We know where the cursor usually is: cursorPosition
    // The content inside the braces starts at triggerIndex + 2

    // We want to replace from (triggerIndex + 2) to (currPos?) OR until the closing brace?
    // Since we are in strict mode/tracking mode, we assume the closing brace is immediately after the cursor
    // or further if we edited in middle.

    const contentStart = triggerIndex + 2;
    // We replace everything from contentStart up to the current selection end/cursor
    // OR we could replace the whole token if we want to be safe, but we don't track the closing brace index.
    // Given the strict mode logic, we are likely at the end of the text or inside.

    const textarea = textareaWrapperRef.current?.querySelector("textarea");
    if (!textarea) return;

    // Use current selection from textarea to be safe
    const selectionEnd = textarea.selectionEnd;

    // Reconstruct value:
    // prefix (0 to contentStart) + secretKey + suffix (selectionEnd to end)

    // Wait, if user moved cursor back? `selectionEnd` might be in middle.
    // But `filterQuery` uses (triggerIndex+2, cursorPosition).
    // Let's replace the range that constituted the filter query + any selection.

    // If I typed `D`, value is `${D}`.
    // I want `${DJANGO}`.
    // Replace `D` with `DJANGO`.

    const newValue =
      value.substring(0, contentStart) +
      secretKey +
      value.substring(selectionEnd); // We assume we overwrite until the cursor/selection end.

    // What if there is a closing brace `}`?
    // The `}` is at `value.substring(selectionEnd)`?
    // No, if value is `${DJANGO_SEC}`, and cursor at end, the `}` is at index `selectionEnd`?
    // Let's check `handleKeyDown`: it inserts `${}`. So `}` is after the cursor.
    // So `value.substring(selectionEnd)` starts with `}`.
    // Perfect.

    onChange(newValue);
    setShowSuggestions(false);
    setTriggerIndex(null);

    requestAnimationFrame(() => {
      textarea.focus();
      // Cursor should be after the inserted secret
      const newCursorPos = contentStart + secretKey.length;
      // We want to move past the closing brace?
      // User flow: insert secret -> done. Usually want to move OUT of braces?
      // Or stay inside? Usually outside.
      // But let's just put it at end of secret key, so inside the `}`.
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    });
  };

  // Filter suggestions based on typed text
  const filterQuery =
    showSuggestions &&
    triggerIndex !== null &&
    cursorPosition !== null &&
    cursorPosition >= triggerIndex + 2
      ? value.substring(triggerIndex + 2, cursorPosition)
      : "";

  const filteredSuggestions = suggestions.filter((s) =>
    s.startsWith(filterQuery),
  );

  return (
    <div className="flex flex-col h-full relative">
      {/* Editor Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-background/50 text-xs text-muted-foreground backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-4">
          <span>Plain Text</span>
          <span className="text-muted-foreground">|</span>
          <span>UTF-8</span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldAlert size={12} className="text-warning" />
          <span>Value is encrypted at rest</span>
        </div>
      </div>

      {/* Editor Area */}
      <div className="flex-1 relative flex overflow-auto" ref={editorRef}>
        {/* Line Numbers Gutter */}
        <div
          ref={lineNumbersRef}
          className="bg-background/50 border-r border-border flex flex-col items-end pr-3 pl-2 py-2 text-xs font-mono text-muted-foreground select-none overflow-hidden"
          style={{ minHeight: "100%" }}
        >
          {Array.from({
            length: Math.max(
              (value || "").split("\n").length,
              Math.ceil((editorHeight || 500) / 24),
            ),
          }).map((_, i) => {
            return (
              <div key={i} className="leading-6 h-6">
                {i + 1}
              </div>
            );
          })}
        </div>

        {/* Textarea */}
        <div
          ref={textareaWrapperRef}
          className="flex-1 min-h-full relative h-full"
        >
          <Textarea
            classNames={{
              input:
                "font-mono text-sm leading-6 bg-transparent !text-foreground resize-none overflow-hidden min-h-full! max-h-full!",
              inputWrapper:
                "bg-transparent! shadow-none items-start py-2 px-4 hover:bg-transparent focus-within:bg-transparent rounded-none min-h-full h-full",
              innerWrapper: "bg-transparent",
              base: "min-h-full h-full",
            }}
            minRows={Math.max(
              (value || "").split("\n").length,
              Math.ceil((editorHeight || 500) / 24),
            )}
            onFocus={onFocus}
            onBlur={onBlur}
            value={value || ""}
            onValueChange={onChange}
            onKeyDown={handleKeyDown}
            onSelect={handleCursorChange}
            onClick={handleCursorChange}
            onKeyUp={handleCursorChange}
            placeholder="Enter secret value here..."
            disableAnimation
          />
        </div>

        {/* Secrets Autocomplete Popup */}
        {showSuggestions && (
          <div className="absolute top-10 left-12 z-50 w-64 max-h-60 overflow-y-auto bg-content1 border border-border rounded-xl shadow-lg animate-in fade-in zoom-in-95 duration-100">
            <div className="p-2 border-b border-white/5 text-[10px] uppercase font-bold text-muted-foreground tracking-wider bg-background/50 backdrop-blur-md z-50 sticky top-0">
              References
            </div>
            {filteredSuggestions.length > 0 ? (
              <Listbox
                aria-label="Secrets"
                variant="flat"
                onAction={(key) => insertSecret(key as string)}
                classNames={{
                  base: "p-0 gap-0",
                }}
              >
                {filteredSuggestions.map((secret) => (
                  <ListboxItem
                    key={secret}
                    description="Reference this secret"
                    startContent={
                      <Variable size={16} className="text-secondary" />
                    }
                    className="data-[hover=true]:bg-default-100/50"
                  >
                    {secret}
                  </ListboxItem>
                ))}
              </Listbox>
            ) : (
              <div className="p-4 text-center text-xs text-muted-foreground">
                No matching secrets found.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
