import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  type DragEndEvent,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

import type { Question } from "@entities/question";
import type { Round } from "@entities/round";
import { formatDeadlineLeft } from "@entities/moderation";
import { questionTypeLabel } from "@entities/session";
import { cn } from "@shared/lib/cn";
import { Badge } from "@shared/ui";

export function QuestionList({
  questions,
  rounds,
  selectedId,
  canEdit,
  onSelect,
  onReorder,
  onReorderRound,
  flaggedDeadlines,
}: {
  questions: Question[];
  rounds?: Round[];
  selectedId: string | null;
  canEdit: boolean;
  onSelect: (id: string) => void;
  onReorder?: (ids: string[]) => void;
  onReorderRound?: (roundId: string, ids: string[]) => void;
  flaggedDeadlines?: Record<string, string>;
}) {
  if (rounds && rounds.length > 0) {
    return (
      <GroupedList
        questions={questions}
        rounds={rounds}
        selectedId={selectedId}
        canEdit={canEdit}
        onSelect={onSelect}
        onReorderRound={onReorderRound}
        flaggedDeadlines={flaggedDeadlines}
      />
    );
  }

  return (
    <SortableList
      questions={questions}
      selectedId={selectedId}
      canEdit={canEdit}
      onSelect={onSelect}
      onReorder={onReorder}
      flaggedDeadlines={flaggedDeadlines}
    />
  );
}

function GroupedList({
  questions,
  rounds,
  selectedId,
  canEdit,
  onSelect,
  onReorderRound,
  flaggedDeadlines,
}: {
  questions: Question[];
  rounds: Round[];
  selectedId: string | null;
  canEdit: boolean;
  onSelect: (id: string) => void;
  onReorderRound?: (roundId: string, ids: string[]) => void;
  flaggedDeadlines?: Record<string, string>;
}) {
  return (
    <div className="flex flex-col gap-4">
      {rounds.map((round) => {
        const roundQuestions = questions.filter((question) => question.round_id === round.id);
        return (
          <section key={round.id}>
            <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
              <span className="truncate">{round.title}</span>
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                {roundQuestions.length}
              </span>
            </h3>
            <SortableList
              questions={roundQuestions}
              selectedId={selectedId}
              canEdit={canEdit}
              onSelect={onSelect}
              onReorder={onReorderRound ? (ids) => onReorderRound(round.id, ids) : undefined}
              flaggedDeadlines={flaggedDeadlines}
            />
          </section>
        );
      })}
    </div>
  );
}

function SortableList({
  questions,
  selectedId,
  canEdit,
  onSelect,
  onReorder,
  flaggedDeadlines,
}: {
  questions: Question[];
  selectedId: string | null;
  canEdit: boolean;
  onSelect: (id: string) => void;
  onReorder?: (ids: string[]) => void;
  flaggedDeadlines?: Record<string, string>;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(event: DragEndEvent) {
    if (!onReorder) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = questions.map((question) => question.id);
    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove(ids, oldIndex, newIndex));
  }

  if (questions.length === 0) {
    return <p className="text-sm text-stone-500">В игре ещё нет вопросов.</p>;
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={questions.map((question) => question.id)} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-col gap-2">
          {questions.map((question, index) => (
            <SortableQuestion
              key={question.id}
              index={index}
              question={question}
              selected={question.id === selectedId}
              canEdit={canEdit}
              onSelect={onSelect}
              flagDeadline={flaggedDeadlines?.[question.id]}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableQuestion({
  question,
  index,
  selected,
  canEdit,
  onSelect,
  flagDeadline,
}: {
  question: Question;
  index: number;
  selected: boolean;
  canEdit: boolean;
  onSelect: (id: string) => void;
  flagDeadline?: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: question.id,
    disabled: !canEdit,
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-2 rounded-lg border px-2 py-2 transition",
        selected ? "border-orange-500/60 bg-orange-50" : "border-stone-200 bg-white hover:border-stone-300",
      )}
    >
      {canEdit ? (
        <button
          type="button"
          className="cursor-grab rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
          aria-label="Перетащить вопрос"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={16} />
        </button>
      ) : (
        <span className="w-2" />
      )}
      <button type="button" className="min-w-0 flex-1 px-1 py-1 text-left" onClick={() => onSelect(question.id)}>
        <span className="block truncate text-sm font-medium">
          {index + 1}. {question.text}
        </span>
        <span className="text-xs text-stone-500">
          {questionTypeLabel[question.type]} · {question.points} б. · {question.time_limit_sec} с
        </span>
      </button>
      {flagDeadline ? (
        <span
          className="flex shrink-0 flex-col items-end gap-0.5"
          title="В вопросе стоп-слово — исправьте до дедлайна, иначе вопрос скроется"
        >
          <Badge tone="danger">Стоп-слово</Badge>
          <span className="text-[10px] text-red-600">{formatDeadlineLeft(flagDeadline)}</span>
        </span>
      ) : null}
    </li>
  );
}
