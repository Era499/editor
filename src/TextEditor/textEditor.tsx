import type React from "react";
import "../TextEditor/textEditor.css";
import { useState, useRef, useEffect } from "react";
import { Bold, Italic, Underline, Strikethrough, AlignLeft, AlignCenter, AlignRight, AlignJustify, List, ListOrdered, CheckSquare, Link2, ImageIcon, Video, Table, Smile, Paperclip, Undo, Redo, Code, Quote, Minus, FileText, MessageSquare, Save, Moon, Sun, AtSign, Zap, X } from "lucide-react";

export default function ChatBox() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState([""]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [autoSave, setAutoSave] = useState(true);
  const [images, setImages] = useState<{ id: number; src: string | ArrayBuffer | null; name: string }[]>([]);
  const [previewImage, setPreviewImage] = useState<{
    id: number;
    src: string | ArrayBuffer | null;
    name: string;
  } | null>(null);
  const [files, setFiles] = useState<{ id: number; url: string; name: string; type: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  const [textStyle, setTextStyle] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikethrough: false,
    code: false,
    align: "left",
    fontSize: "16px",
    fontFamily: "Arial",
    textColor: "#000000",
    bgColor: "#ffffff",
  });

  // Word and character counter (strip HTML tags)
  useEffect(() => {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = message;
    const textContent = tempDiv.textContent || tempDiv.innerText || "";
    const words = textContent
      .trim()
      .split(/\s+/)
      .filter((word) => word.length > 0).length;
    setWordCount(words);
    setCharCount(textContent.length);
  }, [message]);

  // Auto-save functionality
  useEffect(() => {
    if (autoSave && message) {
      const timer = setTimeout(() => {
        localStorage.setItem("draft", message);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [message, autoSave]);

  // Load draft on mount
  useEffect(() => {
    const draft = localStorage.getItem("draft");
    if (draft && editorRef.current) {
      editorRef.current.innerHTML = draft;
      setMessage(draft);
    }
  }, []);

  // Update editor content when message changes externally
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== message) {
      editorRef.current.innerHTML = message;
    }
  }, [message]);

  // Cleanup object URLs when component unmounts or files are removed
  useEffect(() => {
    return () => {
      files.forEach((file) => {
        URL.revokeObjectURL(file.url);
      });
    };
  }, [files]);

  // Function to remove image from editor
  const removeImageFromEditor = (imageId: number) => {
    console.log("removeImageFromEditor called with imageId:", imageId);
    if (!editorRef.current) {
      console.log("Editor ref is null");
      return;
    }
    if (!imageId || isNaN(imageId)) {
      console.log("Invalid imageId:", imageId);
      return;
    }

    let container: HTMLElement | null = null;
    container = editorRef.current.querySelector(`span[data-image-container="${imageId}"]`) as HTMLElement;
    console.log("Method 1 - container found:", !!container);

    if (!container) {
      const img = editorRef.current.querySelector(`img[data-image-id="${imageId}"]`) as HTMLImageElement;
      console.log("Method 2 - img found:", !!img);
      if (img) {
        container = img.closest("span[data-image-container]") as HTMLElement;
        if (!container) {
          container = img.closest('span[style*="position: relative"]') as HTMLElement;
        }
        if (!container && img.parentElement && img.parentElement.tagName === "SPAN") {
          container = img.parentElement as HTMLElement;
        }
        if (!container && img.parentElement) {
          container = img.parentElement as HTMLElement;
        }
      }
    }

    console.log("Final container found:", !!container);

    if (container && container.parentNode) {
      console.log("Removing container");
      const nextSibling = container.nextSibling;
      if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE && nextSibling.textContent === " ") {
        nextSibling.remove();
      }
      const prevSibling = container.previousSibling;
      if (prevSibling && prevSibling.nodeType === Node.TEXT_NODE && prevSibling.textContent === " ") {
        prevSibling.remove();
      }
      container.remove();
      console.log("Container removed successfully");
    } else {
      console.log("Container not found, trying fallback");
      const img = editorRef.current.querySelector(`img[data-image-id="${imageId}"]`) as HTMLImageElement;
      if (img) {
        console.log("Found image directly, removing");
        const parent = img.parentElement;
        if (parent && parent.tagName === "SPAN") {
          parent.remove();
        } else {
          img.remove();
        }
        console.log("Image removed");
      } else {
        console.log("Image not found at all");
      }
    }

    setImages((prev) => prev.filter((i) => i.id !== imageId));

    if (editorRef.current) {
      const newMessage = editorRef.current.innerHTML;
      setMessage(newMessage);
      const newHistory = [...history.slice(0, historyIndex + 1), newMessage];
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }

    setTimeout(() => {
      restoreImageContainerButtons();
    }, 100);
  };

  const restoreImageContainerButtons = () => {
    if (!editorRef.current) return;

    const imageContainers1 = editorRef.current.querySelectorAll("span[data-image-container]");
    const imageContainers2 = editorRef.current.querySelectorAll('span[style*="position: relative"]');

    const allContainers = new Set<HTMLElement>();
    imageContainers1.forEach((el) => allContainers.add(el as HTMLElement));
    imageContainers2.forEach((el) => {
      const img = (el as HTMLElement).querySelector("img[data-image-id]");
      if (img) {
        allContainers.add(el as HTMLElement);
      }
    });

    allContainers.forEach((containerEl) => {
      let imageId = containerEl.getAttribute("data-image-container");

      if (!imageId) {
        const img = containerEl.querySelector("img[data-image-id]");
        if (img) {
          imageId = img.getAttribute("data-image-id");
        }
      }

      if (imageId) {
        if (!containerEl.classList.contains("image-container")) {
          containerEl.className = "image-container";
        }

        let removeBtn = containerEl.querySelector(`button[data-remove-btn="${imageId}"]`) as HTMLButtonElement;
        if (!removeBtn) {
          const img = containerEl.querySelector("img[data-image-id]");
          if (img) {
            removeBtn = document.createElement("button");
            removeBtn.innerHTML = "×";
            removeBtn.className = "image-remove-button";
            removeBtn.style.display = "block";
            removeBtn.style.visibility = "visible";
            removeBtn.setAttribute("data-remove-btn", imageId);
            removeBtn.type = "button";
            containerEl.appendChild(removeBtn);
          }
        }

        if (removeBtn) {
          const id = Number.parseInt(imageId);
          if (id > 0 && !isNaN(id)) {
            const newBtn = removeBtn.cloneNode(true) as HTMLButtonElement;
            if (removeBtn.parentNode) {
              removeBtn.parentNode.replaceChild(newBtn, removeBtn);
              removeBtn = newBtn;
            }

            const handleRemoveClick = (e: Event) => {
              e.preventDefault();
              e.stopPropagation();
              if (e instanceof MouseEvent) {
                e.cancelBubble = true;
                e.stopImmediatePropagation();
              }
              removeImageFromEditor(id);
              setTimeout(() => {
                restoreImageContainerButtons();
              }, 0);
              return false;
            };

            removeBtn.onclick = handleRemoveClick;
            removeBtn.addEventListener("click", handleRemoveClick, true);
            removeBtn.addEventListener("click", handleRemoveClick, false);
            removeBtn.setAttribute("onclick", `console.log('Restored button onclick triggered, imageId: ${id}'); event.preventDefault(); event.stopPropagation(); if(window.removeImageFromEditor) { window.removeImageFromEditor(${id}); } return false;`);
            (removeBtn as any).__removeHandler = handleRemoveClick;

            removeBtn.addEventListener(
              "mousedown",
              (e) => {
                e.stopPropagation();
              },
              true
            );

            removeBtn.addEventListener(
              "mouseup",
              (e) => {
                e.stopPropagation();
              },
              true
            );

            removeBtn.className = "image-remove-button";
            removeBtn.style.display = "block";
            removeBtn.style.visibility = "visible";
            removeBtn.type = "button";
            removeBtn.setAttribute("data-remove-btn", imageId);
            (removeBtn as any).__imageId = id;
          }
        }

        if (!containerEl.getAttribute("data-image-container")) {
          containerEl.setAttribute("data-image-container", imageId);
        }
      }
    });
  };

  const removeFileFromEditor = (fileId: number) => {
    if (!editorRef.current) return;

    const link = editorRef.current.querySelector(`a[data-file-id="${fileId}"]`);
    if (link) {
      const nextSibling = link.nextSibling;
      if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE && nextSibling.textContent === " ") {
        nextSibling.remove();
      }
      link.remove();

      const file = files.find((f) => f.id === fileId);
      if (file) {
        URL.revokeObjectURL(file.url);
      }
      setFiles((prev) => prev.filter((f) => f.id !== fileId));

      const newMessage = editorRef.current.innerHTML;
      setMessage(newMessage);
      const newHistory = [...history.slice(0, historyIndex + 1), newMessage];
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }
  };

  // Add placeholder CSS and image click handlers
  useEffect(() => {
    (window as any).removeImageFromEditor = (imageId: number) => {
      console.log("Window.removeImageFromEditor called with imageId:", imageId);
      removeImageFromEditor(imageId);
    };

    const style = document.createElement("style");
    style.textContent = `
      [contenteditable][data-placeholder]:empty:before {
        content: attr(data-placeholder);
        color: #9ca3af;
        pointer-events: none;
      }
      [contenteditable] img {
        cursor: pointer;
      }
      [contenteditable] img:hover {
        opacity: 0.8;
        outline: 2px solid #3b82f6;
        outline-offset: 2px;
      }
    `;
    document.head.appendChild(style);

    const handleImageClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      let button: HTMLElement | null = null;

      if (target.tagName === "BUTTON" && (target.getAttribute("data-remove-btn") || target.getAttribute("data-delete-btn"))) {
        button = target;
      } else if (target.parentElement && target.parentElement.tagName === "BUTTON") {
        const parentBtn = target.parentElement as HTMLElement;
        if (parentBtn.getAttribute("data-remove-btn") || parentBtn.getAttribute("data-delete-btn")) {
          button = parentBtn;
        }
      } else {
        button = target.closest("button[data-remove-btn], button[data-delete-btn]") as HTMLElement;
      }

      if (!button && editorRef.current) {
        const allButtons = editorRef.current.querySelectorAll("button[data-remove-btn], button[data-delete-btn]");
        allButtons.forEach((btn) => {
          if (btn.contains(target) || btn === target) {
            button = btn as HTMLElement;
          }
        });
      }

      if (!button) {
        let current: HTMLElement | null = target;
        while (current && current !== editorRef.current) {
          if (current.tagName === "BUTTON" && (current.getAttribute("data-remove-btn") || current.getAttribute("data-delete-btn"))) {
            button = current;
            break;
          }
          current = current.parentElement;
        }
      }

      if (button) {
        console.log("Global handler: Button found");
        let imageId: number | null = null;

        const imageIdStr = button.getAttribute("data-remove-btn") || button.getAttribute("data-delete-btn");
        if (imageIdStr) {
          imageId = Number.parseInt(imageIdStr);
          console.log("Global handler: ImageId from data attribute:", imageId);
        }

        if ((!imageId || isNaN(imageId)) && (button as any).__imageId) {
          imageId = (button as any).__imageId;
          console.log("Global handler: ImageId from __imageId property:", imageId);
        }

        if (imageId && imageId > 0 && !isNaN(imageId)) {
          console.log("Global handler: Removing image with id:", imageId);
          e.preventDefault();
          e.stopPropagation();
          e.cancelBubble = true;
          e.stopImmediatePropagation();
          removeImageFromEditor(imageId);
          setTimeout(() => {
            restoreImageContainerButtons();
          }, 0);
          return false;
        } else {
          console.log("Global handler: Could not find valid imageId");
        }
      }

      if (target.tagName === "IMG" && !target.closest("button")) {
        const src = (target as HTMLImageElement).src;
        const alt = (target as HTMLImageElement).alt || "Image";
        const id = Number.parseInt(target.getAttribute("data-image-id") || "0");
        const img = images.find((i) => i.id === id) || { id, src, name: alt };
        setPreviewImage(img);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === "Delete" || e.key === "Backspace") && editorRef.current) {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const container = range.commonAncestorContainer;

          if (range.collapsed) {
            if (container.nodeType === Node.TEXT_NODE) {
              const textNode = container as Text;
              if (range.startOffset === 0 && e.key === "Backspace") {
                const textContent = textNode.textContent || "";
                if (textContent.trim().length > 0) {
                  return;
                }

                if (textContent.length === 0) {
                  const prevSibling = textNode.previousSibling;
                  if (prevSibling) {
                    if ((prevSibling as HTMLElement).tagName === "SPAN") {
                      const span = prevSibling as HTMLElement;
                      const img = span.querySelector("img[data-image-id]");
                      if (img) {
                        const imageId = Number.parseInt(img.getAttribute("data-image-id") || "0");
                        e.preventDefault();
                        removeImageFromEditor(imageId);
                        return;
                      }
                    }
                    if ((prevSibling as HTMLElement).tagName === "A") {
                      const link = prevSibling as HTMLElement;
                      if (link.getAttribute("data-file-id")) {
                        const fileId = Number.parseInt(link.getAttribute("data-file-id") || "0");
                        e.preventDefault();
                        removeFileFromEditor(fileId);
                        return;
                      }
                    }
                  }
                }
                return;
              } else if (range.startOffset > 0 && e.key === "Backspace") {
                setTimeout(() => {
                  if (editorRef.current) {
                    restoreImageContainerButtons();
                  }
                }, 0);
                return;
              }
            }
          }

          if (e.key === "Delete" || e.key === "Backspace") {
            setTimeout(() => {
              if (editorRef.current) {
                restoreImageContainerButtons();
              }
            }, 0);
          }

          let imageContainer: HTMLElement | null = null;
          if (container.nodeType === Node.ELEMENT_NODE) {
            imageContainer = (container as HTMLElement).closest('span[style*="position: relative"]');
          } else if (container.parentElement) {
            imageContainer = container.parentElement.closest('span[style*="position: relative"]');
          }

          if (imageContainer) {
            const img = imageContainer.querySelector("img");
            if (img) {
              const imageId = Number.parseInt(img.getAttribute("data-image-id") || "0");
              e.preventDefault();
              removeImageFromEditor(imageId);
              return;
            }
          }

          let fileLink: HTMLElement | null = null;
          if (container.nodeType === Node.ELEMENT_NODE) {
            fileLink = (container as HTMLElement).closest("a[data-file-id]");
          } else if (container.parentElement) {
            fileLink = container.parentElement.closest("a[data-file-id]");
          }

          if (fileLink) {
            const fileId = Number.parseInt(fileLink.getAttribute("data-file-id") || "0");
            e.preventDefault();
            removeFileFromEditor(fileId);
          }
        }
      }
    };

    const handleImageContainerMouseEnter = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const container = target.closest("span[data-image-container]");
      if (container) {
        const removeBtn = container.querySelector("button[data-remove-btn]") as HTMLElement;
        if (removeBtn) {
          removeBtn.style.display = "block";
        }
        const deleteBtn = container.querySelector("button[data-delete-btn]") as HTMLElement;
        if (deleteBtn) {
          deleteBtn.style.display = "block";
        }
      }
    };

    const handleImageContainerMouseLeave = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const container = target.closest("span[data-image-container]");
      if (container && !container.contains(e.relatedTarget as Node)) {
        const removeBtn = container.querySelector("button[data-remove-btn]") as HTMLElement;
        if (removeBtn) {
          removeBtn.style.display = "none";
        }
        const deleteBtn = container.querySelector("button[data-delete-btn]") as HTMLElement;
        if (deleteBtn) {
          deleteBtn.style.display = "none";
        }
      }
    };

    if (editorRef.current) {
      editorRef.current.addEventListener("click", handleImageClick, true);
      editorRef.current.addEventListener("click", handleImageClick, false);
      editorRef.current.addEventListener("keydown", handleKeyDown);
      editorRef.current.addEventListener("mouseover", handleImageContainerMouseEnter, true);
      editorRef.current.addEventListener("mouseout", handleImageContainerMouseLeave, true);

      let restoreTimeout: ReturnType<typeof setTimeout> | null = null;
      const observer = new MutationObserver((mutations) => {
        const hasRelevantChanges = mutations.some((mutation) => {
          if (mutation.type === "childList" && (mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0)) {
            return true;
          }
          if (mutation.type === "attributes") {
            return true;
          }
          return false;
        });

        if (hasRelevantChanges) {
          if (restoreTimeout) {
            clearTimeout(restoreTimeout);
          }
          restoreTimeout = setTimeout(() => {
            restoreImageContainerButtons();
          }, 50);
        }
      });

      observer.observe(editorRef.current, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["data-image-container", "data-remove-btn"],
      });
      (editorRef.current as any)._imageObserver = observer;
    }

    return () => {
      document.head.removeChild(style);
      if ((window as any).removeImageFromEditor) {
        delete (window as any).removeImageFromEditor;
      }
      if (editorRef.current) {
        editorRef.current.removeEventListener("click", handleImageClick, true);
        editorRef.current.removeEventListener("click", handleImageClick, false);
        editorRef.current.removeEventListener("keydown", handleKeyDown);

        if ((editorRef.current as any)._imageObserver) {
          (editorRef.current as any)._imageObserver.disconnect();
          delete (editorRef.current as any)._imageObserver;
        }
        editorRef.current.removeEventListener("mouseover", handleImageContainerMouseEnter, true);
        editorRef.current.removeEventListener("mouseout", handleImageContainerMouseLeave, true);
      }
    };
  }, [images]);

  // Close image preview on ESC key
  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && previewImage) {
        setPreviewImage(null);
      }
    };
    if (previewImage) {
      window.addEventListener("keydown", handleEscKey);
      return () => {
        window.removeEventListener("keydown", handleEscKey);
      };
    }
  }, [previewImage]);

  // Ensure editor has focus before applying formatting
  const ensureEditorFocus = () => {
    if (editorRef.current) {
      editorRef.current.focus();
    }
  };

  const applyStyle = (command: string) => {
    ensureEditorFocus();
    document.execCommand(command, false);
    handleEditorChange();
  };

  const setAlignment = (align: string) => {
    ensureEditorFocus();

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      handleEditorChange();
      return;
    }

    const range = selection.getRangeAt(0);

    let blockElement: HTMLElement | null = null;
    let container = range.commonAncestorContainer;

    while (container && container !== editorRef.current) {
      if (container.nodeType === Node.ELEMENT_NODE) {
        const element = container as HTMLElement;
        if (element.tagName === "DIV" || element.tagName === "P") {
          blockElement = element;
          break;
        }
      }
      const parent = container.parentNode;
      if (!parent) break;
      container = parent;
    }

    const textGap = "12px";

    if (blockElement) {
      blockElement.className = `aligned-text ${align}`;
      blockElement.style.textAlign = align;
      blockElement.style.paddingLeft = textGap;
      blockElement.style.paddingRight = textGap;
    } else {
      const div = document.createElement("div");
      div.className = `aligned-text ${align}`;
      div.style.textAlign = align;
      div.style.paddingLeft = textGap;
      div.style.paddingRight = textGap;

      if (!range.collapsed) {
        try {
          range.surroundContents(div);
        } catch (e) {
          const contents = range.extractContents();
          div.appendChild(contents);
          range.insertNode(div);
        }
      } else {
        div.appendChild(document.createTextNode("\u200B"));
        range.insertNode(div);
        range.setStart(div, 0);
        range.collapse(true);
      }
    }

    selection.removeAllRanges();
    selection.addRange(range);
    handleEditorChange();
  };

  const setFontSize = (size: string) => {
    ensureEditorFocus();
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      if (!range.collapsed) {
        const span = document.createElement("span");
        span.style.fontSize = size;
        try {
          range.surroundContents(span);
        } catch (e) {
          const contents = range.extractContents();
          span.appendChild(contents);
          range.insertNode(span);
        }
        handleEditorChange();
      }
    }
  };

  const setFontFamily = (family: string) => {
    ensureEditorFocus();
    document.execCommand("fontName", false, family);
    handleEditorChange();
  };

  const setTextColor = (color: string) => {
    ensureEditorFocus();
    document.execCommand("foreColor", false, color);
    handleEditorChange();
  };

  const setBgColor = (color: string) => {
    ensureEditorFocus();
    document.execCommand("backColor", false, color);
    handleEditorChange();
  };

  const handleUndo = () => {
    document.execCommand("undo", false);
    if (editorRef.current) {
      setMessage(editorRef.current.innerHTML);
    }
  };

  const handleRedo = () => {
    document.execCommand("redo", false);
    if (editorRef.current) {
      setMessage(editorRef.current.innerHTML);
    }
  };

  const handleEditorChange = () => {
    if (editorRef.current) {
      const newMessage = editorRef.current.innerHTML;
      setMessage(newMessage);
      const newHistory = [...history.slice(0, historyIndex + 1), newMessage];
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);

      setTimeout(() => {
        restoreImageContainerButtons();
      }, 0);
    }
  };

  const insertText = (text: string) => {
    if (!editorRef.current) return;

    editorRef.current.focus();

    const selection = window.getSelection();
    let range: Range;

    if (selection && selection.rangeCount > 0) {
      range = selection.getRangeAt(0);

      if (!editorRef.current.contains(range.commonAncestorContainer)) {
        range = document.createRange();
        range.selectNodeContents(editorRef.current);
        range.collapse(false);
      }
    } else {
      range = document.createRange();
      range.selectNodeContents(editorRef.current);
      range.collapse(false);
    }

    let needsSpace = false;

    if (range.collapsed) {
      const startContainer = range.startContainer;

      if (startContainer.nodeType === Node.TEXT_NODE) {
        const textNode = startContainer as Text;
        if (range.startOffset === 0) {
          const prevSibling = textNode.previousSibling;
          if (prevSibling) {
            if ((prevSibling as HTMLElement).tagName === "A") {
              const link = prevSibling as HTMLElement;
              if (link.getAttribute("data-file-id")) {
                if (!textNode.textContent || !textNode.textContent.trim().startsWith(" ")) {
                  needsSpace = true;
                }
              }
            } else if ((prevSibling as HTMLElement).tagName === "SPAN") {
              const span = prevSibling as HTMLElement;
              const img = span.querySelector("img[data-image-id]");
              if (img) {
                if (!textNode.textContent || !textNode.textContent.trim().startsWith(" ")) {
                  needsSpace = true;
                }
              }
            }
          }
        } else {
          const textBefore = textNode.textContent?.substring(0, range.startOffset) || "";
          if (textBefore.length > 0 && !textBefore.endsWith(" ")) {
            const prevSibling = textNode.previousSibling;
            if (prevSibling) {
              if ((prevSibling as HTMLElement).tagName === "SPAN") {
                const span = prevSibling as HTMLElement;
                const img = span.querySelector("img[data-image-id]");
                if (img) {
                  needsSpace = true;
                }
              }
            }
          }
        }
      } else {
        const prevSibling = startContainer.previousSibling;
        if (prevSibling) {
          if ((prevSibling as HTMLElement).tagName === "A") {
            const link = prevSibling as HTMLElement;
            if (link.getAttribute("data-file-id")) {
              needsSpace = true;
            }
          } else if ((prevSibling as HTMLElement).tagName === "SPAN") {
            const span = prevSibling as HTMLElement;
            const img = span.querySelector("img[data-image-id]");
            if (img) {
              needsSpace = true;
            }
          }
        }
      }
    }

    range.deleteContents();
    if (needsSpace) {
      const spaceNode = document.createTextNode(" ");
      range.insertNode(spaceNode);
      range.setStart(range.startContainer, range.startOffset); // Ensure range is updated after insertNode
      range.collapse(true);
    }

    const textNode = document.createTextNode(text);
    range.insertNode(textNode);

    range.setStartAfter(textNode);
    range.collapse(true);

    selection?.removeAllRanges();
    selection?.addRange(range);

    handleEditorChange();
  };

  const insertImageAtCursor = (src: string, name: string, id: number) => {
    if (!editorRef.current) return;
    const selection = window.getSelection();
    let range: Range;

    if (!selection || selection.rangeCount === 0) {
      range = document.createRange();
      range.selectNodeContents(editorRef.current);
      range.collapse(false);
    } else {
      range = selection.getRangeAt(0);
      if (!editorRef.current.contains(range.commonAncestorContainer)) {
        range = document.createRange();
        range.selectNodeContents(editorRef.current);
        range.collapse(false);
      }
    }

    const needsSpaceBefore = (() => {
      if (range.collapsed) {
        const startContainer = range.startContainer;

        if (startContainer.nodeType === Node.TEXT_NODE) {
          const textNode = startContainer as Text;
          if (range.startOffset > 0) {
            const textBefore = textNode.textContent?.substring(0, range.startOffset) || "";
            if (textBefore.trim().length > 0 && !textBefore.endsWith(" ")) {
              return true;
            }
          }

          let prevSibling = textNode.previousSibling;
          while (prevSibling) {
            if (prevSibling.nodeType === Node.TEXT_NODE) {
              const prevText = (prevSibling as Text).textContent || "";
              if (prevText.trim().length > 0 && !prevText.endsWith(" ")) {
                return true;
              }
            } else if (prevSibling.nodeType === Node.ELEMENT_NODE) {
              const prevEl = prevSibling as HTMLElement;
              if (prevEl.querySelector("img[data-image-id]") || prevEl.querySelector("a[data-file-id]") || prevEl.tagName === "A" || prevEl.tagName === "SPAN") {
                return true;
              }
            }
            prevSibling = prevSibling.previousSibling;
          }
        } else if (startContainer.nodeType === Node.ELEMENT_NODE) {
          const el = startContainer as HTMLElement;

          if (range.startOffset > 0) {
            const childNodes = Array.from(el.childNodes);
            if (childNodes.length > 0 && range.startOffset > 0) {
              const prevChild = childNodes[range.startOffset - 1];
              if (prevChild) {
                if (prevChild.nodeType === Node.TEXT_NODE) {
                  const prevText = (prevChild as Text).textContent || "";
                  if (prevText.trim().length > 0 && !prevText.endsWith(" ")) {
                    return true;
                  }
                } else if (prevChild.nodeType === Node.ELEMENT_NODE) {
                  return true;
                }
              }
            }
          }

          let prevSibling = el.previousSibling;
          while (prevSibling) {
            if (prevSibling.nodeType === Node.TEXT_NODE) {
              const prevText = (prevSibling as Text).textContent || "";
              if (prevText.trim().length > 0 && !prevText.endsWith(" ")) {
                return true;
              }
            } else if (prevSibling.nodeType === Node.ELEMENT_NODE) {
              const prevEl = prevSibling as HTMLElement;
              if (prevEl.querySelector("img[data-image-id]") || prevEl.querySelector("a[data-file-id]") || prevEl.tagName === "A" || prevEl.tagName === "SPAN") {
                return true;
              }
            }
            prevSibling = prevSibling.previousSibling;
          }
        }
      }
      return false;
    })();

    const container = document.createElement("span");
    container.className = "image-container";
    container.setAttribute("data-image-container", id.toString());

    const img = document.createElement("img");
    img.src = src as string;
    img.alt = name;
    img.setAttribute("data-image-id", id.toString());

    const removeBtn = document.createElement("button");
    removeBtn.innerHTML = "×";
    removeBtn.className = "image-remove-button";
    removeBtn.setAttribute("data-remove-btn", id.toString());
    removeBtn.type = "button";
    (removeBtn as any).__imageId = id;

    const handleRemoveClick = (e: Event) => {
      console.log("Button clicked, imageId:", id);
      e.preventDefault();
      e.stopPropagation();
      if (e instanceof MouseEvent) {
        e.cancelBubble = true;
        e.stopImmediatePropagation();
      }
      console.log("Calling removeImageFromEditor with id:", id);
      removeImageFromEditor(id);
      return false;
    };
    (removeBtn as any).__removeHandler = handleRemoveClick;
    (removeBtn as any).__imageId = id;

    removeBtn.onclick = handleRemoveClick;
    removeBtn.addEventListener("click", handleRemoveClick, true);
    removeBtn.addEventListener("click", handleRemoveClick, false);
    removeBtn.setAttribute("onclick", `console.log('Inline onclick triggered, imageId: ${id}'); event.preventDefault(); event.stopPropagation(); if(window.removeImageFromEditor) { window.removeImageFromEditor(${id}); } return false;`);

    removeBtn.addEventListener(
      "mousedown",
      (e) => {
        e.stopPropagation();
      },
      true
    );

    removeBtn.addEventListener(
      "mouseup",
      (e) => {
        e.stopPropagation();
      },
      true
    );

    removeBtn.style.display = "block";
    removeBtn.style.visibility = "visible";
    removeBtn.style.pointerEvents = "auto";
    removeBtn.style.userSelect = "none";

    container.appendChild(img);
    container.appendChild(removeBtn);

    const showRemoveBtn = () => {
      const btn = container.querySelector(`button[data-remove-btn="${id}"]`) as HTMLElement;
      if (btn) {
        btn.style.display = "block";
      }
    };

    const hideRemoveBtn = () => {
      const btn = container.querySelector(`button[data-remove-btn="${id}"]`) as HTMLElement;
      if (btn) {
        btn.style.display = "none";
      }
    };

    container.addEventListener("mouseenter", showRemoveBtn);
    container.addEventListener("mouseleave", hideRemoveBtn);

    container.addEventListener(
      "click",
      (e) => {
        const target = e.target as HTMLElement;
        if (target.closest("button[data-remove-btn]") || target.closest("button[data-delete-btn]")) {
          return;
        }
      },
      false
    );

    img.addEventListener("mouseenter", showRemoveBtn);
    img.addEventListener("mouseleave", hideRemoveBtn);

    if (needsSpaceBefore) {
      const spaceBefore = document.createTextNode(" ");
      range.insertNode(spaceBefore);
      range.setStartAfter(spaceBefore);
      range.collapse(true);
    }

    range.deleteContents();
    range.insertNode(container);
    const spaceAfter = document.createTextNode(" ");
    range.setStartAfter(container);
    range.collapse(true);
    range.insertNode(spaceAfter);

    range.setStartAfter(spaceAfter);
    range.collapse(true);

    if (selection) {
      selection.removeAllRanges();
      selection.addRange(range);
    }

    setTimeout(() => {
      if (container.parentNode) {
        const nextSibling = container.nextSibling;
        if (!nextSibling || (nextSibling.nodeType === Node.TEXT_NODE && nextSibling.textContent !== " ") || nextSibling.nodeType === Node.ELEMENT_NODE) {
          const newSpace = document.createTextNode(" ");
          if (nextSibling) {
            container.parentNode.insertBefore(newSpace, nextSibling);
          } else {
            container.parentNode.appendChild(newSpace);
          }
        }
      }
    }, 0);

    if (editorRef.current) {
      const newMessage = editorRef.current.innerHTML;
      setMessage(newMessage);
      const newHistory = [...history.slice(0, historyIndex + 1), newMessage];
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }

    setTimeout(() => {
      if (editorRef.current) {
        const newSelection = window.getSelection();
        if (newSelection && spaceAfter) {
          try {
            const endRange = document.createRange();
            endRange.setStartAfter(spaceAfter);
            endRange.collapse(true);
            newSelection.removeAllRanges();
            newSelection.addRange(endRange);
            editorRef.current.focus();
          } catch (e) {
            const endRange = document.createRange();
            endRange.selectNodeContents(editorRef.current);
            endRange.collapse(false);
            newSelection.removeAllRanges();
            newSelection.addRange(endRange);
            editorRef.current.focus();
          }
        }
      }

      restoreImageContainerButtons();
    }, 100);
  };

  const handleImageUpload = (e) => {
    const uploadedFiles = Array.from(e.target.files || []) as File[];
    if (!uploadedFiles.length) return;

    const processFile = (index: number) => {
      if (index >= uploadedFiles.length) {
        e.target.value = "";
        return;
      }
      const file = uploadedFiles[index];
      const id = Date.now() + Math.random() + index;
      const reader = new FileReader();

      reader.onload = (event) => {
        if (!event.target) {
          processFile(index + 1);
          return;
        }

        const src = event.target.result;

        setImages((prev) => [...prev, { id, src, name: file.name }]);

        insertImageAtCursor(src as string, file.name, id);

        setTimeout(() => {
          restoreImageContainerButtons();
        }, 150);

        processFile(index + 1);
      };

      reader.onerror = () => {
        processFile(index + 1);
      };

      reader.readAsDataURL(file);
    };
    processFile(0);
  };

  const insertFileAtCursor = (url: string, name: string, fileType: string, id: number) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    const selection = window.getSelection();
    let range: Range;
    if (selection && selection.rangeCount > 0) {
      range = selection.getRangeAt(0);
      if (!editorRef.current.contains(range.commonAncestorContainer)) {
        range = document.createRange();
        range.selectNodeContents(editorRef.current);
        range.collapse(false);
      }
    } else {
      range = document.createRange();
      range.selectNodeContents(editorRef.current);
      range.collapse(false);
    }

    let needsSpaceBefore = false;
    if (range.collapsed) {
      const startContainer = range.startContainer;

      if (startContainer.nodeType === Node.TEXT_NODE) {
        const textNode = startContainer as Text;
        if (range.startOffset === 0) {
          const prevSibling = textNode.previousSibling;
          if (prevSibling) {
            if (prevSibling.nodeType === Node.TEXT_NODE) {
              const prevText = prevSibling.textContent || "";
              if (prevText.length > 0 && !prevText.endsWith(" ")) {
                needsSpaceBefore = true;
              }
            } else {
              needsSpaceBefore = true;
            }
          }
        } else {
          const textBefore = textNode.textContent?.substring(0, range.startOffset) || "";
          if (textBefore.length > 0 && !textBefore.endsWith(" ")) {
            needsSpaceBefore = true;
          }
        }
      } else {
        const prevSibling = startContainer.previousSibling;
        if (prevSibling) {
          if (prevSibling.nodeType === Node.TEXT_NODE) {
            const prevText = prevSibling.textContent || "";
            if (prevText.length > 0 && !prevText.endsWith(" ")) {
              needsSpaceBefore = true;
            }
          } else {
            needsSpaceBefore = true;
          }
        }
      }
    }

    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = `${name}`;
    link.className = "file-link";
    link.setAttribute("data-file-id", id.toString());

    link.onclick = (e) => {
      e.preventDefault();
      window.open(url, "_blank", "noopener,noreferrer");
    };

    range.deleteContents();

    if (needsSpaceBefore) {
      const spaceBefore = document.createTextNode(" ");
      range.insertNode(spaceBefore);
      range.setStartAfter(spaceBefore);
      range.collapse(true);
    }

    range.insertNode(link);
    const spaceAfter = document.createTextNode(" ");
    range.insertNode(spaceAfter);

    range.setStartAfter(spaceAfter);
    range.collapse(true);
    selection?.removeAllRanges();
    selection?.addRange(range);

    if (editorRef.current) {
      const newMessage = editorRef.current.innerHTML;
      setMessage(newMessage);
      const newHistory = [...history.slice(0, historyIndex + 1), newMessage];
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }

    setTimeout(() => {
      if (editorRef.current) {
        const newSelection = window.getSelection();
        if (newSelection) {
          const endRange = document.createRange();
          endRange.selectNodeContents(editorRef.current);
          endRange.collapse(false);
          newSelection.removeAllRanges();
          newSelection.addRange(endRange);
          editorRef.current.focus();
        }
      }
    }, 0);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = Array.from(e.target.files || []) as File[];
    if (!uploadedFiles.length) return;

    const processFile = (index: number) => {
      if (index >= uploadedFiles.length) {
        e.target.value = "";
        return;
      }
      const file = uploadedFiles[index];
      const id = Date.now() + Math.random() + index;

      const fileUrl = URL.createObjectURL(file);

      setFiles((prev) => [...prev, { id, url: fileUrl, name: file.name, type: file.type }]);

      insertFileAtCursor(fileUrl, file.name, file.type, id);

      if (index < uploadedFiles.length - 1) {
        setTimeout(() => {
          processFile(index + 1);
        }, 50);
      } else {
        processFile(index + 1);
      }
    };
    processFile(0);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      if (item.type.indexOf("image") !== -1) {
        e.preventDefault();

        const blob = item.getAsFile();
        if (!blob) return;
        const reader = new FileReader();
        reader.onload = (event) => {
          if (!event.target) return;
          const id = Date.now();
          const src = event.target.result;
          setImages((prev) => [...prev, { id, src, name: "Pasted image" }]);

          insertImageAtCursor(src as string, "Pasted image", id);
        };
        reader.readAsDataURL(blob);
        break;
      }

      if (item.kind === "file" && item.type.indexOf("image") === -1) {
        e.preventDefault();

        const blob = item.getAsFile();
        if (!blob) return;

        const id = Date.now() + Math.random();
        const fileUrl = URL.createObjectURL(blob);

        setFiles((prev) => [...prev, { id, url: fileUrl, name: blob.name || "Pasted file", type: blob.type }]);

        insertFileAtCursor(fileUrl, blob.name || "Pasted file", blob.type, id);
        break;
      }
    }
  };

  const removeImage = (id) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
    setPreviewImage((prev) => (prev && prev.id === id ? null : prev));
  };

  const emojis = ["😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊", "😇", "🙂", "😉", "😌", "😍", "🥰", "😘", "😗", "😙", "😚", "😋", "😛", "😝", "😜", "🤪", "🤨", "🧐", "🤓", "😎", "🤩", "🥳", "👍", "👎", "👏", "🙌", "🤝", "❤️", "💕", "💖", "✨", "🔥", "💯"];

  const templates = [
    { name: "Greeting", text: "Hello! How can I help you today?" },
    { name: "Thank You", text: "Thank you for your message. I appreciate your time." },
    { name: "Follow Up", text: "Following up on our previous conversation..." },
    { name: "Meeting", text: "Let's schedule a meeting to discuss this further." },
  ];

  const exportAs = (format) => {
    const blob = new Blob([message], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `message.${format}`;
    a.click();
  };

  return (
    <div className={`chatbox-container ${darkMode ? "dark-mode" : ""}`}>
      <div className="chatbox-wrapper">
        {/* Chat Button */}
        <div className="chatbox-button-wrapper">
          <button onClick={() => setIsFormOpen(!isFormOpen)} className="chatbox-open-button">
            <MessageSquare size={20} />
            <span>Open Editor</span>
          </button>
        </div>

        {/* Chat Box Form */}
        {isFormOpen && (
          <div className={`chatbox-form ${darkMode ? "chatbox-form-dark" : ""}`}>
            {/* Header */}
            <div className="chatbox-header">
              <h2 className="chatbox-header-title">Advanced Message Editor</h2>
              <div className="chatbox-header-actions">
                <button onClick={() => setDarkMode(!darkMode)} className="chatbox-icon-button" title="Toggle Theme">
                  {darkMode ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <button onClick={() => setAutoSave(!autoSave)} className={`chatbox-icon-button ${autoSave ? "chatbox-active-icon" : ""}`} title="Auto-save">
                  <Save size={18} />
                </button>
              </div>
            </div>

            {/* Text Area - ContentEditable Editor */}
            <div className="chatbox-textarea-wrapper">
              <div className={`chatbox-textarea-container ${darkMode ? "chatbox-textarea-container-dark" : ""}`}>
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={handleEditorChange}
                  onKeyUp={() => {
                    setTimeout(() => {
                      restoreImageContainerButtons();
                    }, 0);
                  }}
                  onPaste={handlePaste}
                  onBlur={handleEditorChange}
                  className="chatbox-editor"
                  data-placeholder="Type your message here... (Paste images with Ctrl+V)"
                />
              </div>
            </div>

            {/* Main Toolbar */}
            <div className={`chatbox-toolbar-bottom ${darkMode ? "chatbox-toolbar-dark" : ""}`}>
              <div className="chatbox-toolbar-content">
                {/* Basic Formatting */}
                <div className="chatbox-tool-group">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      applyStyle("bold");
                    }}
                    className="chatbox-tool-button"
                    title="Bold"
                  >
                    <Bold size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      applyStyle("italic");
                    }}
                    className="chatbox-tool-button"
                    title="Italic"
                  >
                    <Italic size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      applyStyle("underline");
                    }}
                    className="chatbox-tool-button"
                    title="Underline"
                  >
                    <Underline size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      applyStyle("strikeThrough");
                    }}
                    className="chatbox-tool-button"
                    title="Strikethrough"
                  >
                    <Strikethrough size={18} />
                  </button>
                </div>

                {/* Font Controls */}
                <div className="chatbox-tool-group">
                  <select
                    value={textStyle.fontSize}
                    onChange={(e) => {
                      e.preventDefault();
                      setFontSize(e.target.value);
                    }}
                    onMouseDown={(e) => {
                      ensureEditorFocus();
                    }}
                    className="chatbox-select-box"
                    title="Font Size"
                  >
                    <option value="12px">12px</option>
                    <option value="14px">14px</option>
                    <option value="16px">16px</option>
                    <option value="18px">18px</option>
                    <option value="20px">20px</option>
                    <option value="24px">24px</option>
                  </select>
                  <select
                    value={textStyle.fontFamily}
                    onChange={(e) => {
                      e.preventDefault();
                      setFontFamily(e.target.value);
                    }}
                    onMouseDown={(e) => {
                      ensureEditorFocus();
                    }}
                    className="chatbox-select-box"
                    title="Font Family"
                  >
                    <option value="Arial">Arial</option>
                    <option value="Times New Roman">Times</option>
                    <option value="Courier New">Courier</option>
                    <option value="Georgia">Georgia</option>
                    <option value="Verdana">Verdana</option>
                  </select>
                  <input
                    type="color"
                    value={textStyle.textColor}
                    onChange={(e) => {
                      setTextColor(e.target.value);
                    }}
                    onMouseDown={(e) => {
                      ensureEditorFocus();
                    }}
                    className="chatbox-color-picker"
                    title="Text Color"
                  />
                  <input
                    type="color"
                    value={textStyle.bgColor}
                    onChange={(e) => {
                      setBgColor(e.target.value);
                    }}
                    onMouseDown={(e) => {
                      ensureEditorFocus();
                    }}
                    className="chatbox-color-picker"
                    title="Highlight Color"
                  />
                </div>

                {/* Alignment */}
                <div className="chatbox-tool-group">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setAlignment("left");
                    }}
                    className="chatbox-tool-button"
                    title="Align Left"
                  >
                    <AlignLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setAlignment("center");
                    }}
                    className="chatbox-tool-button"
                    title="Align Center"
                  >
                    <AlignCenter size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setAlignment("right");
                    }}
                    className="chatbox-tool-button"
                    title="Align Right"
                  >
                    <AlignRight size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setAlignment("justify");
                    }}
                    className="chatbox-tool-button"
                    title="Justify"
                  >
                    <AlignJustify size={18} />
                  </button>
                </div>

                {/* Lists */}
                <div className="chatbox-tool-group">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      applyStyle("insertUnorderedList");
                    }}
                    className="chatbox-tool-button"
                    title="Bullet List"
                  >
                    <List size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      applyStyle("insertOrderedList");
                    }}
                    className="chatbox-tool-button"
                    title="Numbered List"
                  >
                    <ListOrdered size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      insertText("☐ ");
                    }}
                    className="chatbox-tool-button"
                    title="Checkbox"
                  >
                    <CheckSquare size={18} />
                  </button>
                </div>

                {/* Insert Options */}
                <div className="chatbox-tool-group">
                  <button onClick={() => imageInputRef.current?.click()} className="chatbox-tool-button" title="Insert Image">
                    <ImageIcon size={18} />
                  </button>
                  <input ref={imageInputRef} type="file" accept="image/*" multiple onChange={handleImageUpload} style={{ display: "none" }} />

                  <button onClick={() => fileInputRef.current?.click()} className="chatbox-tool-button" title="Upload File">
                    <Paperclip size={18} />
                  </button>
                  <input ref={fileInputRef} type="file" multiple onChange={handleFileUpload} style={{ display: "none" }} />

                  <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="chatbox-tool-button" title="Emoji">
                    <Smile size={18} />
                  </button>
                </div>

                {/* Editing Tools */}
                <div className="chatbox-tool-group">
                  <button onClick={handleUndo} className="chatbox-tool-button" title="Undo">
                    <Undo size={18} />
                  </button>
                  <button onClick={handleRedo} className="chatbox-tool-button" title="Redo">
                    <Redo size={18} />
                  </button>
                  <button onClick={() => insertText("\n```\ncode\n```\n")} className="chatbox-tool-button" title="Code Block">
                    <Code size={18} />
                  </button>
                  <button onClick={() => insertText("\n---\n")} className="chatbox-tool-button" title="Horizontal Line">
                    <Minus size={18} />
                  </button>
                </div>

                {/* Advanced Features */}
                <div className="chatbox-tool-group">
                  <button onClick={() => insertText("@")} className="chatbox-tool-button" title="Mention">
                    <AtSign size={18} />
                  </button>
                  <button onClick={() => setShowTemplates(!showTemplates)} className="chatbox-tool-button" title="Templates">
                    <FileText size={18} />
                  </button>
                  <button onClick={() => insertText("/")} className="chatbox-tool-button" title="Slash Command">
                    <Zap size={18} />
                  </button>
                </div>
              </div>
            </div>

            {/* Emoji Picker */}
            {showEmojiPicker && (
              <div className="chatbox-emoji-picker">
                <div className="chatbox-emoji-header">
                  <span>Select Emoji</span>
                  <button onClick={() => setShowEmojiPicker(false)} className="chatbox-close-btn">
                    <X size={16} />
                  </button>
                </div>
                <div className="chatbox-emoji-grid">
                  {emojis.map((emoji, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        insertText(emoji);
                        setShowEmojiPicker(false);
                      }}
                      className="chatbox-emoji-btn"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Large image preview modal */}
            {previewImage && (
              <div className="chatbox-image-preview-overlay" onClick={() => setPreviewImage(null)}>
                <div className="chatbox-image-preview-content" onClick={(e) => e.stopPropagation()}>
                  <img src={(previewImage.src as string) || "/placeholder.svg"} alt={previewImage.name || "Preview image"} className="chatbox-image-preview-large" />
                  <div className="chatbox-image-preview-footer">
                    <span className="chatbox-image-preview-name">{previewImage.name || "Image"}</span>
                    <button type="button" onClick={() => setPreviewImage(null)} className="chatbox-image-preview-close">
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Link Modal */}
            {showLinkModal && (
              <div className="chatbox-modal">
                <div className="chatbox-modal-content">
                  <h3>Insert Link</h3>
                  <input type="text" placeholder="Enter URL..." value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} className="chatbox-modal-input" />
                  <div className="chatbox-modal-actions">
                    <button
                      onClick={() => {
                        insertText(`[Link](${linkUrl})`);
                        setShowLinkModal(false);
                        setLinkUrl("");
                      }}
                      className="chatbox-modal-btn"
                    >
                      Insert
                    </button>
                    <button
                      onClick={() => {
                        setShowLinkModal(false);
                        setLinkUrl("");
                      }}
                      className="chatbox-modal-btn-cancel"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Templates Panel */}
            {showTemplates && (
              <div className="chatbox-templates-panel">
                <div className="chatbox-emoji-header">
                  <span>Quick Templates</span>
                  <button onClick={() => setShowTemplates(false)} className="chatbox-close-btn">
                    <X size={16} />
                  </button>
                </div>
                {templates.map((template, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      insertText(template.text);
                      setShowTemplates(false);
                    }}
                    className="chatbox-template-btn"
                  >
                    {template.name}
                  </button>
                ))}
              </div>
            )}

            {/* Footer */}
            <div className={`chatbox-footer ${darkMode ? "chatbox-footer-dark" : ""}`}>
              <div className="chatbox-footer-left">
                <button
                  onClick={() => {
                    if (editorRef.current) {
                      editorRef.current.innerHTML = "";
                    }
                    setMessage("");
                    setImages([]);
                    localStorage.removeItem("draft");
                  }}
                  className="chatbox-clear-button"
                >
                  Clear All
                </button>
                <div className="chatbox-export-group">
                  <span style={{ fontSize: "14px", marginRight: "8px" }}>Export:</span>
                  <button onClick={() => exportAs("txt")} className="chatbox-export-btn">
                    TXT
                  </button>
                  <button onClick={() => exportAs("md")} className="chatbox-export-btn">
                    MD
                  </button>
                </div>
              </div>
              <div className="chatbox-action-buttons">
                <button onClick={() => setIsFormOpen(false)} className="chatbox-cancel-button">
                  Cancel
                </button>
                <button
                  onClick={() => {
                    console.log("Message sent:", message);
                    alert("Message sent!");
                    if (editorRef.current) {
                      editorRef.current.innerHTML = "";
                    }
                    setMessage("");
                    setImages([]);
                    localStorage.removeItem("draft");
                  }}
                  className="chatbox-send-button"
                >
                  Send Message
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
