"use client";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  useCreateCustomerNote,
  useCustomerNotes,
} from "@/queries/useCustomers";
import { format, formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  MessageSquarePlus,
  PenLine,
  Send,
  StickyNote,
  User,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

interface NotesProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerName?: string;
  customerId?: number;
}

export function NotesProfileModal({
  isOpen,
  onClose,
  customerName,
  customerId,
}: NotesProfileModalProps) {
  const [newNote, setNewNote] = useState("");
  const [expandedNotes, setExpandedNotes] = useState<Set<string>>(new Set());
  const [selectedNoteId, setSelectedNoteId] = useState<number | null>(null);
  const inputAreaRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const { data: notesData, isLoading } = useCustomerNotes(customerId, {
    page_index: 1,
    page_size: 50,
  });
  const { mutate: createNote, isPending: isCreatingNote } =
    useCreateCustomerNote(customerId);
  const notesHistory = useMemo(() => notesData?.items || [], [notesData]);

  const selectedNote = useMemo(() => {
    if (!selectedNoteId) return null;
    return notesHistory.find((n) => n.id === selectedNoteId) || null;
  }, [selectedNoteId, notesHistory]);

  const truncateContent = (content: string, maxLength = 80) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + "...";
  };

  const toggleNoteExpansion = (noteId: string) => {
    const newExpanded = new Set(expandedNotes);
    if (newExpanded.has(noteId)) {
      newExpanded.delete(noteId);
    } else {
      newExpanded.add(noteId);
    }
    setExpandedNotes(newExpanded);
  };

  const handleSaveNewNote = () => {
    if (!newNote.trim()) return;
    if (!customerId) {
      toast.error("Không tìm thấy khách hàng.");
      return;
    }
    createNote(
      { note: newNote.trim() },
      {
        onSuccess: () => {
          setNewNote("");
          toast.success("Đã lưu ghi chú thành công!");
        },
        onError: () => {
          toast.error("Không thể lưu ghi chú. Vui lòng thử lại.");
        },
      },
    );
  };

  const resizeTextarea = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    const minHeight = 120;
    let maxHeight = textarea.scrollHeight;
    if (inputAreaRef.current && footerRef.current) {
      const reservedSpace = footerRef.current.clientHeight + 16;
      maxHeight = Math.max(minHeight, inputAreaRef.current.clientHeight - reservedSpace);
    }
    const nextHeight = Math.max(minHeight, Math.min(textarea.scrollHeight, maxHeight));
    textarea.style.height = `${nextHeight}px`;
  };

  useEffect(() => {
    if (!isOpen) return;
    resizeTextarea();
  }, [isOpen, newNote]);

  useEffect(() => {
    if (!isOpen) return;
    const handleResize = () => resizeTextarea();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) return;
    setNewNote("");
    setSelectedNoteId(null);
    setExpandedNotes(new Set());
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[1000px] h-[85vh] max-h-[700px] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-100 flex items-center justify-center">
              <StickyNote className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Ghi chú khách hàng
              </h2>
              <p className="text-sm text-slate-500">
                {customerName || "Khách hàng"}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 hover:bg-slate-200 rounded-lg"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Main Content - 2 Columns: List (large) | Input (small) */}
        <div className="flex flex-1 min-h-0">
          {/* Left Column - Notes List (takes most space) */}
          <div className="flex-1 flex flex-col bg-white border-r border-slate-200">
            {/* List Header */}
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-medium text-slate-700">
                    Danh sách ghi chú
                  </span>
                </div>
                <span className="text-xs font-medium text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full">
                  {notesHistory.length}
                </span>
              </div>
            </div>

            {/* Notes List */}
            <ScrollArea className="flex-1">
              {isLoading ? (
                <div className="flex items-center justify-center py-16">
                  <div className="text-sm text-slate-500">Đang tải...</div>
                </div>
              ) : notesHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-4">
                  <div className="h-14 w-14 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                    <StickyNote className="w-7 h-7 text-slate-400" />
                  </div>
                  <p className="text-sm text-slate-500 text-center">
                    Chưa có ghi chú nào
                  </p>
                  <p className="text-xs text-slate-400 text-center mt-1">
                    Nhập ghi chú mới ở khung bên phải
                  </p>
                </div>
              ) : (
                <div className="p-3 grid gap-3">
                  {notesHistory.map((note) => {
                    const isSelected = selectedNoteId === note.id;

                    return (
                      <div
                        key={note.id}
                        onClick={() =>
                          setSelectedNoteId(isSelected ? null : note.id)
                        }
                        className={`
                          p-4 rounded-xl cursor-pointer transition-all duration-150 border
                          ${
                            isSelected
                              ? "bg-amber-50 border-amber-300 shadow-sm"
                              : "bg-slate-50 border-slate-200 hover:bg-slate-100 hover:border-slate-300"
                          }
                        `}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <div
                              className={`h-7 w-7 rounded-lg flex items-center justify-center ${isSelected ? "bg-amber-200" : "bg-slate-200"}`}
                            >
                              <PenLine
                                className={`w-3.5 h-3.5 ${isSelected ? "text-amber-700" : "text-slate-500"}`}
                              />
                            </div>
                            <span className="text-xs font-medium text-slate-600">
                              {format(
                                new Date(note.created_date),
                                "dd/MM/yyyy HH:mm",
                              )}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {formatDistanceToNow(new Date(note.created_date), {
                              addSuffix: true,
                              locale: vi,
                            })}
                          </span>
                        </div>
                        <p
                          className={`text-sm leading-relaxed whitespace-pre-wrap ${isSelected ? "text-slate-800" : "text-slate-600"} ${!isSelected ? "line-clamp-3" : ""}`}
                        >
                          {note.note}
                        </p>
                        <div className="flex items-center gap-1 mt-2 pt-2 border-t border-slate-200/50">
                          <User className="w-3 h-3 text-slate-400" />
                          <span className="text-[11px] text-slate-400">
                            {note.created_by}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Right Column - Compact Input */}
          <div className="w-[400px]  shrink-0 flex flex-col bg-slate-50">
            {/* Input Header */}
            <div className="px-4 py-3 border-b border-slate-200 bg-amber-50">
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="w-4 h-4 text-amber-600" />
                <span className="text-sm font-medium text-amber-800">
                  Thêm ghi chú
                </span>
              </div>
            </div>

            {/* Input Area */}
            <div ref={inputAreaRef} className="flex-1 flex flex-col p-4">
              {!customerId ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <div className="h-10 w-10 rounded-full bg-rose-100 flex items-center justify-center mx-auto mb-2">
                      <X className="w-5 h-5 text-rose-500" />
                    </div>
                    <p className="text-xs text-slate-500">
                      Không thể tạo ghi chú
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <textarea
                    ref={textareaRef}
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.ctrlKey && e.key === "Enter") {
                        handleSaveNewNote();
                      }
                    }}
                    onInput={resizeTextarea}
                    placeholder="Nhập nội dung ghi chú..."
                    className="w-full min-h-[120px] resize-none bg-white rounded-lg p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300 border border-slate-200 focus:border-amber-400 transition-all"
                  />

                  <div ref={footerRef}>
                    <div className="flex items-center justify-between mt-2 text-[11px] text-slate-400">
                      <span>{newNote.length}/500</span>
                      <span>Ctrl+Enter lưu</span>
                    </div>

                    <Button
                      onClick={handleSaveNewNote}
                      disabled={!newNote.trim() || isCreatingNote}
                      className="my-3 w-full h-9 bg-amber-500 hover:bg-amber-600 text-white text-sm"
                    >
                      {isCreatingNote ? (
                        "Đang lưu..."
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Lưu ghi chú
                        </>
                      )}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
