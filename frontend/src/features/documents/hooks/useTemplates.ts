import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { downloadBlob } from "../../../shared/lib/download";
import {
  deleteTemplate,
  fillTemplate,
  listTemplates,
  markField,
  suggestValues,
  templateText,
  uploadTemplate,
} from "../api";
import { documentKeys } from "../queryKeys";

/** Every template, and ways to add and delete one. */
export function useTemplates() {
  const queryClient = useQueryClient();
  const templates = useQuery({ queryKey: documentKeys.templates, queryFn: listTemplates });
  const refresh = () => queryClient.invalidateQueries({ queryKey: documentKeys.templates });
  const upload = useMutation({ mutationFn: uploadTemplate, onSuccess: refresh });
  const remove = useMutation({ mutationFn: deleteTemplate, onSuccess: refresh });
  return {
    templates: templates.data ?? [],
    isLoading: templates.isPending,
    upload: upload.mutateAsync,
    isUploading: upload.isPending,
    remove: remove.mutate,
    error: templates.error?.message ?? upload.error?.message ?? null,
  };
}

/** One template's text, turning text into fields, the Writer's suggestions, and filling it. */
export function useTemplateFill(templateId: string) {
  const queryClient = useQueryClient();
  const text = useQuery({
    queryKey: documentKeys.templateText(templateId),
    queryFn: () => templateText(templateId),
  });
  const mark = useMutation({
    mutationFn: ({ selected, field }: { selected: string; field: string }) =>
      markField(templateId, selected, field),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: documentKeys.templates }),
  });
  const suggest = useMutation({
    mutationFn: (request: string) => suggestValues(templateId, request),
  });
  const fill = useMutation({
    mutationFn: (values: Record<string, string>) => fillTemplate(templateId, values),
    onSuccess: (file) => downloadBlob(file.filename, file.blob),
  });
  return {
    paragraphs: text.data ?? [],
    mark: mark.mutateAsync,
    suggest: suggest.mutateAsync,
    isSuggesting: suggest.isPending,
    fill: fill.mutate,
    isFilling: fill.isPending,
    error: mark.error?.message ?? suggest.error?.message ?? fill.error?.message ?? null,
  };
}
