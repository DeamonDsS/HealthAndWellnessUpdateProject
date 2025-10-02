import React, { useState, useEffect, useCallback } from "react";
import {
  Brain,
  Cpu,
  CheckCircle,
  Power,
  PlayCircle,
  Plus,
  MoreVertical,
  Trash2,
  Edit,
  Send,
  X,
  Loader2,
  FileText,
  MessageSquare,
  History,
  Printer,
  Trash2 as TrashIcon,
  List,
  Zap,
  HeartPulse,
  BarChart2,
  Menu,
  LayoutGrid,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import ResultChartView from "../../components/chatbotdashboard/Chatbotdashboard/ResultChartView";
import PerformanceAnalyticsTab from "../../components/chatbotdashboard/Chatbotdashboard/PerformanceAnalyticsTab";
import { useTheme } from "../../ThemeProvider";
import {
  IUpdateSetPayload,
  OllamaModel,
  IEvaluationSet,
  IEvaluationResult,
  IChatbotConfig,
} from "../../interface/chatbot/IModelManagement";
import {
  getOllamaModels,
  getEvaluationSets,
  createEvaluationSet,
  deleteEvaluationSet,
  getEvaluationSetDetails,
  addQuestionToSet,
  deleteQuestion,
  runEvaluation,
  listEvaluationResults,
  getEvaluationResultDetails,
  softDeleteEvaluationResult,
  getChatbotConfig,
  updateChatbotConfig,
  updateEvaluationSet,
} from "../../services/chatbot/ModelManagementService";
import { ConfirmationModal } from "../../components/chatbotdashboard/Modal/ConfirmationModal";
import FeedbackAnalyticsTab from "../../components/chatbotdashboard/Chatbotdashboard/FeedbackAnalyticsTab";
import { toast } from "sonner";
import { Headdashbord } from "../../components/pub/headdashbord";

// --- Helper Components ---

const LoadingSpinner = ({ className = "w-5 h-5" }: { className?: string }) => (
  <Loader2 className={`${className} animate-spin text-blue-500`} />
);

const StatusBadge = ({ status }: { status: string }) => {
  const { t } = useTranslation("modelEval");
  const statusStyles: { [key: string]: string } = {
    running:
      "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 animate-pulse",
    completed:
      "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    failed: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    pending:
      "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  };
  const statusText: { [key: string]: string } = {
    running: t("results_status_running"),
    completed: t("results_status_completed"),
    failed: t("results_status_failed"),
    pending: t("results_status_pending"),
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full ${
        statusStyles[status] || "bg-gray-100 text-gray-800"
      }`}
    >
      {statusText[status] || status}
    </span>
  );
};

// --- Tab: Model Management ---

const ModelManagementTab = ({
  onEvaluateClick,
}: {
  onEvaluateClick: (model: OllamaModel) => void;
}) => {
  const { t } = useTranslation("modelEval");
  const [models, setModels] = useState<OllamaModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatbotConfig, setChatbotConfig] = useState<IChatbotConfig | null>(
    null
  );
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: "mode" | "model" | null;
    data?: any;
  }>({ isOpen: false, type: null });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const modelDisplayMapping: {
    [key: string]: { friendlyName: string; description: string };
  } = {
    "gemma3:4b": {
      friendlyName: t("model_friendly_name_standard"),
      description: t("model_description_standard"),
    },
    "nomic-embed-text:latest": {
      friendlyName: t("model_friendly_name_doc"),
      description: t("model_description_doc"),
    },
  };

  const fetchInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [modelsResponse, configResponse] = await Promise.all([
        getOllamaModels(),
        getChatbotConfig(),
      ]);
      setChatbotConfig(configResponse);
      const modelsWithFriendlyNames = modelsResponse.models.map((model) => {
        const displayInfo = modelDisplayMapping[model.name] || {
          friendlyName: model.name,
          description: t("model_description_none"),
        };
        return {
          ...model,
          ...displayInfo,
          isActive: model.name === configResponse.active_model,
        };
      });
      setModels(modelsWithFriendlyNames);
    } catch (error) {
      console.error("Failed to fetch initial data:", error);
      toast.error(t("toast_error_fetch_data"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const performSetActiveModel = async (modelName: string) => {
    if (!chatbotConfig) return;
    setIsSubmitting(true);
    const previousModel = chatbotConfig.active_model;
    setChatbotConfig({ ...chatbotConfig, active_model: modelName });
    setModels(models.map((m) => ({ ...m, isActive: m.name === modelName })));
    try {
      await updateChatbotConfig({ active_model: modelName });
      toast.success(t("toast_success_set_active"));
    } catch (error) {
      toast.error(t("toast_error_set_active"));
      setChatbotConfig({ ...chatbotConfig, active_model: previousModel });
      setModels(
        models.map((m) => ({ ...m, isActive: m.name === previousModel }))
      );
    } finally {
      setIsSubmitting(false);
      setModalState({ isOpen: false, type: null });
    }
  };

  const performToggleMode = async () => {
    if (!chatbotConfig) return;
    setIsSubmitting(true);
    const newMode = chatbotConfig.active_mode === "llm" ? "keyword" : "llm";
    try {
      const response = await updateChatbotConfig({ active_mode: newMode });
      setChatbotConfig(response.current_config);
      toast.success(t("toast_success_switch_mode"));
    } catch (error) {
      toast.error(t("toast_error_switch_mode"));
    } finally {
      setIsSubmitting(false);
      setModalState({ isOpen: false, type: null });
    }
  };

  const handleSetActiveClick = (modelName: string) =>
    setModalState({ isOpen: true, type: "model", data: modelName });
  const handleToggleModeClick = () =>
    setModalState({ isOpen: true, type: "mode" });
  const handleConfirmAction = () => {
    if (modalState.type === "model" && modalState.data)
      performSetActiveModel(modalState.data);
    else if (modalState.type === "mode") performToggleMode();
  };

  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  const renderLoading = () => (
    <div className="flex justify-center items-center p-20">
      <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
    </div>
  );

  return (
    <>
      <ConfirmationModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState({ isOpen: false, type: null })}
        onConfirm={handleConfirmAction}
        isLoading={isSubmitting}
        title={
          modalState.type === "model"
            ? t("model_confirm_set_active_title")
            : t("model_confirm_switch_mode_title")
        }
        confirmText={
          modalState.type === "model"
            ? t("model_confirm_set_active_button")
            : t("model_confirm_switch_mode_button")
        }
        confirmButtonClass={
          modalState.type === "model"
            ? "bg-green-600 hover:bg-green-700"
            : "bg-yellow-500 hover:bg-yellow-600"
        }
      >
        {modalState.type === "model" && (
          <p
            dangerouslySetInnerHTML={{
              __html: t("model_confirm_set_active_body", {
                modelName:
                  modelDisplayMapping[modalState.data]?.friendlyName ||
                  modalState.data,
              }),
            }}
          />
        )}
        {modalState.type === "mode" && (
          <p
            dangerouslySetInnerHTML={{
              __html: t("model_confirm_switch_mode_body", {
                mode: chatbotConfig?.active_mode === "llm" ? "KEYWORD" : "LLM",
              }),
            }}
          />
        )}
      </ConfirmationModal>

      <div className="space-y-6">
        <div className="bg-gray-100 dark:bg-gray-900/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-semibold text-gray-800 dark:text-gray-200">
              {t("model_mode_title")}
            </h4>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {t("model_mode_description")}
            </p>
          </div>
          {chatbotConfig ? (
            <div className="flex items-center gap-4 flex-shrink-0">
              <span
                className={`font-bold text-sm uppercase ${
                  chatbotConfig.active_mode === "llm"
                    ? "text-blue-500"
                    : "text-gray-500"
                }`}
              >
                LLM
              </span>
              <button
                onClick={handleToggleModeClick}
                disabled={isSubmitting}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 ${
                  chatbotConfig.active_mode === "keyword"
                    ? "bg-green-600"
                    : "bg-gray-300 dark:bg-gray-600"
                }`}
                aria-label="Toggle Chatbot Mode"
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    chatbotConfig.active_mode === "keyword"
                      ? "translate-x-5"
                      : "translate-x-0"
                  }`}
                />
              </button>
              <span
                className={`font-bold text-sm uppercase ${
                  chatbotConfig.active_mode === "keyword"
                    ? "text-green-500"
                    : "text-gray-500"
                }`}
              >
                KEYWORD
              </span>
              {isSubmitting && <LoadingSpinner className="w-4 h-4" />}
            </div>
          ) : (
            <div className="h-6 w-28 bg-gray-200 dark:bg-gray-700 rounded-md animate-pulse"></div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("model_table_header_name")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("model_table_header_size")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("model_table_header_modified")}
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("model_table_header_status")}
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("model_table_header_actions")}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-10">
                    <LoadingSpinner />
                  </td>
                </tr>
              ) : (
                models.map((model: any) => (
                  <tr
                    key={model.name}
                    className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${
                      chatbotConfig?.active_model === model.name
                        ? "bg-green-50 dark:bg-green-900/20"
                        : ""
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Brain
                          className={`w-5 h-5 mr-3 flex-shrink-0 ${
                            chatbotConfig?.active_model === model.name
                              ? "text-green-500"
                              : "text-gray-400 dark:text-gray-500"
                          }`}
                        />
                        <div>
                          <span className="font-bold text-gray-900 dark:text-gray-100">
                            {model.friendlyName}
                          </span>
                          <p
                            className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-xs truncate"
                            title={model.description}
                          >
                            {model.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                      {formatBytes(model.size)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(model.modified_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {chatbotConfig?.active_model === model.name ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                          <CheckCircle className="w-3 h-3 mr-1" />{" "}
                          {t("model_status_active")}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                          {t("model_status_inactive")}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => onEvaluateClick(model)}
                          className="p-2 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                          title={t("model_action_evaluate")}
                        >
                          <PlayCircle className="w-5 h-5" />
                        </button>
                        {chatbotConfig?.active_model !== model.name && (
                          <button
                            onClick={() => handleSetActiveClick(model.name)}
                            className="p-2 rounded-full hover:bg-green-100 dark:hover:bg-green-900/40 text-green-600 dark:text-green-400"
                            title={t("model_action_set_active")}
                          >
                            <Power className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-4">
          {loading
            ? renderLoading()
            : models.map((model: any) => (
                <div
                  key={model.name}
                  className={`p-4 rounded-lg border ${
                    chatbotConfig?.active_model === model.name
                      ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700"
                      : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <Brain
                        className={`w-6 h-6 flex-shrink-0 ${
                          chatbotConfig?.active_model === model.name
                            ? "text-green-500"
                            : "text-gray-400 dark:text-gray-500"
                        }`}
                      />
                      <div>
                        <p className="font-bold text-gray-900 dark:text-gray-100">
                          {model.friendlyName}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {model.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onEvaluateClick(model)}
                        className="p-2 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                        title={t("model_action_evaluate")}
                      >
                        <PlayCircle className="w-5 h-5" />
                      </button>
                      {chatbotConfig?.active_model !== model.name && (
                        <button
                          onClick={() => handleSetActiveClick(model.name)}
                          className="p-2 rounded-full hover:bg-green-100 dark:hover:bg-green-900/40 text-green-600 dark:text-green-400"
                          title={t("model_action_set_active")}
                        >
                          <Power className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center text-sm">
                    <div className="text-gray-600 dark:text-gray-400">
                      <p>
                        <strong>{t("model_table_header_size")}:</strong>{" "}
                        {formatBytes(model.size)}
                      </p>
                      <p>
                        <strong>{t("model_table_header_modified")}:</strong>{" "}
                        {new Date(model.modified_at).toLocaleDateString()}
                      </p>
                    </div>
                    {chatbotConfig?.active_model === model.name ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                        <CheckCircle className="w-3 h-3 mr-1" />{" "}
                        {t("model_status_active")}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                        {t("model_status_inactive")}
                      </span>
                    )}
                  </div>
                </div>
              ))}
        </div>
      </div>
    </>
  );
};

// --- Tab: Evaluation Sets ---

const EvaluationSetsTab = () => {
  const { t } = useTranslation("modelEval");
  const [evalSets, setEvalSets] = useState<IEvaluationSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newSetName, setNewSetName] = useState("");
  const [newSetDescription, setNewSetDescription] = useState("");
  const [selectedSet, setSelectedSet] = useState<IEvaluationSet | null>(null);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [newQuestion, setNewQuestion] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4;

  const totalPages = Math.ceil(evalSets.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentSets = evalSets.slice(startIndex, endIndex);

  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: "deleteSet" | "editSet" | null;
    data?: IEvaluationSet;
  }>({ isOpen: false, type: null });
  const [editingSetData, setEditingSetData] = useState<IUpdateSetPayload>({
    name: "",
    description: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchEvalSets = useCallback(async () => {
    setLoading(true);
    try {
      const sets = await getEvaluationSets();
      setEvalSets(sets);
    } catch (error) {
      console.error("Failed to fetch evaluation sets:", error);
      toast.error(t("toast_error_fetch_sets"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchEvalSets();
  }, [fetchEvalSets]);

  const handleCreateSet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSetName.trim()) return;
    setIsCreating(true);
    try {
      await createEvaluationSet({
        name: newSetName,
        description: newSetDescription,
      });
      setNewSetName("");
      setNewSetDescription("");
      fetchEvalSets();
      toast.success(t("toast_success_create_set"));
    } catch (error) {
      toast.error(t("toast_error_create_set"));
    } finally {
      setIsCreating(false);
    }
  };

  const handleEditClick = (set: IEvaluationSet) => {
    setEditingSetData({ name: set.Name, description: set.Description });
    setModalState({ isOpen: true, type: "editSet", data: set });
  };

  const performEditSet = async () => {
    if (!modalState.data) return;
    setIsSubmitting(true);
    try {
      const updatedSet = await updateEvaluationSet(
        modalState.data.ID,
        editingSetData
      );
      setEvalSets((prev) =>
        prev.map((s) => (s.ID === updatedSet.ID ? updatedSet : s))
      );
      toast.success(t("toast_success_update_set"));
    } catch (error) {
      toast.error(t("toast_error_update_set"));
    } finally {
      setIsSubmitting(false);
      setModalState({ isOpen: false, type: null });
    }
  };

  const handleDeleteClick = (set: IEvaluationSet) => {
    setModalState({ isOpen: true, type: "deleteSet", data: set });
  };

  const performDeleteSet = async () => {
    if (!modalState.data) return;
    setIsSubmitting(true);
    try {
      await deleteEvaluationSet(modalState.data.ID);
      setEvalSets((prev) => prev.filter((s) => s.ID !== modalState.data?.ID));
      if (selectedSet?.ID === modalState.data.ID) setSelectedSet(null);
      toast.success(t("toast_success_delete_set"));
    } catch (error) {
      toast.error(t("toast_error_delete_set"));
    } finally {
      setIsSubmitting(false);
      setModalState({ isOpen: false, type: null });
    }
  };

  const handleConfirmAction = () => {
    if (modalState.type === "deleteSet") performDeleteSet();
    else if (modalState.type === "editSet") performEditSet();
  };

  const handleViewDetails = async (set: IEvaluationSet) => {
    setSelectedSet(set);
    setQuestionsLoading(true);
    try {
      const detailedSet = await getEvaluationSetDetails(set.ID);
      setSelectedSet(detailedSet);
    } catch (error) {
      console.error("Failed to fetch set details:", error);
      toast.error(t("toast_error_fetch_set_details"));
    } finally {
      setQuestionsLoading(false);
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim() || !selectedSet) return;
    try {
      const addedQuestion = await addQuestionToSet(selectedSet.ID, {
        question: newQuestion,
      });
      setSelectedSet((prev) =>
        prev
          ? { ...prev, Questions: [...(prev.Questions || []), addedQuestion] }
          : null
      );
      setEvalSets((prevSets) =>
        prevSets.map((s) =>
          s.ID === selectedSet.ID
            ? { ...s, Questions: [...(s.Questions || []), addedQuestion] }
            : s
        )
      );
      setNewQuestion("");
    } catch (error) {
      toast.error(t("toast_error_add_question"));
    }
  };

  const handleDeleteQuestion = async (questionId: number) => {
    if (!selectedSet) return;
    try {
      await deleteQuestion(questionId);
      setSelectedSet((prev) =>
        prev
          ? {
              ...prev,
              Questions: prev.Questions?.filter((q) => q.ID !== questionId),
            }
          : null
      );
      setEvalSets((prevSets) =>
        prevSets.map((s) =>
          s.ID === selectedSet.ID
            ? {
                ...s,
                Questions: s.Questions?.filter((q) => q.ID !== questionId),
              }
            : s
        )
      );
    } catch (error) {
      toast.error(t("toast_error_delete_question"));
    }
  };

  return (
    <>
      <ConfirmationModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState({ isOpen: false, type: null })}
        onConfirm={handleConfirmAction}
        isLoading={isSubmitting}
        title={
          modalState.type === "deleteSet"
            ? t("sets_modal_delete_title")
            : t("sets_modal_edit_title")
        }
        confirmText={
          modalState.type === "deleteSet"
            ? t("sets_modal_delete_button")
            : t("sets_modal_edit_button")
        }
        confirmButtonClass={
          modalState.type === "deleteSet"
            ? "bg-red-600 hover:bg-red-700"
            : "bg-blue-600 hover:bg-blue-700"
        }
      >
        {modalState.type === "deleteSet" ? (
          <p>{t("sets_modal_delete_body")}</p>
        ) : (
          <div className="space-y-4">
            <input
              type="text"
              placeholder={t("sets_modal_edit_name_placeholder")}
              value={editingSetData.name}
              onChange={(e) =>
                setEditingSetData((prev) => ({ ...prev, name: e.target.value }))
              }
              className="w-full px-3 py-2 border rounded-md text-black"
            />
            <textarea
              placeholder={t("sets_modal_edit_desc_placeholder")}
              value={editingSetData.description}
              onChange={(e) =>
                setEditingSetData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              className="w-full px-3 py-2 border rounded-md text-black"
              rows={3}
            />
          </div>
        )}
      </ConfirmationModal>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 flex flex-col gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-md font-semibold text-gray-700 dark:text-gray-200 p-4 border-b border-gray-200 dark:border-gray-700">
              {t("sets_create_title")}
            </h3>
            <form onSubmit={handleCreateSet} className="p-4 space-y-3">
              <input
                type="text"
                placeholder={t("sets_create_name_placeholder")}
                value={newSetName}
                onChange={(e) => setNewSetName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                required
              />
              <textarea
                placeholder={t("sets_create_desc_placeholder")}
                value={newSetDescription}
                onChange={(e) => setNewSetDescription(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md text-sm h-20 resize-none focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={isCreating}
                className="w-full flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium disabled:bg-blue-400 dark:disabled:bg-blue-800"
              >
                {isCreating ? (
                  <LoadingSpinner className="w-4 h-4" />
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-2" /> {t("sets_create_button")}
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
        <div className="md:col-span-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <h3 className="text-md font-semibold text-gray-700 dark:text-gray-200 p-4 border-b border-gray-200 dark:border-gray-700">
            {t("sets_available_title")} ({evalSets.length})
          </h3>
          {loading ? (
            <div className="p-6 text-center">
              <LoadingSpinner />
            </div>
          ) : (
            <>
              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                {currentSets.map((set) => (
                  <div
                    key={set.ID}
                    className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 group"
                  >
                    <div className="flex justify-between items-center">
                      <div
                        className="cursor-pointer flex-grow mr-4"
                        onClick={() => handleViewDetails(set)}
                      >
                        <p className="font-semibold text-blue-600 dark:text-blue-400 group-hover:underline">
                          {set.Name}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {set.Description || t("sets_no_description")}
                        </p>
                        <div className="text-xs text-gray-400 dark:text-gray-500 mt-2 flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          <span>
                            {t("sets_question_count", {
                              count: set.Questions?.length || 0,
                            })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-center space-x-2 flex-shrink-0">
                        <button
                          onClick={() => handleEditClick(set)}
                          className="p-2 rounded-full hover:bg-yellow-100 dark:hover:bg-yellow-900/40 text-yellow-600 dark:text-yellow-400"
                          title={t("sets_edit_button_tooltip")}
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(set)}
                          className="p-2 rounded-full hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-500"
                          title={t("sets_delete_button_tooltip")}
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {evalSets.length === 0 && (
                  <p className="p-6 text-center text-gray-500 dark:text-gray-400">
                    {t("sets_none_found")}
                  </p>
                )}
              </div>
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-700">
                  <div
                    className="text-sm text-gray-700 dark:text-gray-300"
                    dangerouslySetInnerHTML={{
                      __html: t("sets_pagination_showing", {
                        start: startIndex + 1,
                        end: Math.min(endIndex, evalSets.length),
                        total: evalSets.length,
                      }),
                    }}
                  />
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1 rounded border disabled:opacity-50"
                    >
                      {t("sets_pagination_previous")}
                    </button>
                    <span className="px-2">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="px-3 py-1 rounded border disabled:opacity-50"
                    >
                      {t("sets_pagination_next")}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        {selectedSet && (
          <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-gray-200 dark:border-gray-700">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  {selectedSet.Name}
                </h3>
                <button
                  onClick={() => setSelectedSet(null)}
                  className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                >
                  <X className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                </button>
              </div>
              <div className="flex-grow p-6 overflow-y-auto space-y-4">
                <h4 className="font-semibold text-gray-700 dark:text-gray-300">
                  {t("sets_detail_modal_title")} (
                  {selectedSet.Questions?.length || 0})
                </h4>
                {questionsLoading ? (
                  <div className="text-center py-10">
                    <LoadingSpinner />
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {selectedSet.Questions?.map((q) => (
                      <li
                        key={q.ID}
                        className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-md text-sm group"
                      >
                        <p className="text-gray-800 dark:text-gray-200">
                          {q.Question}
                        </p>
                        <button
                          onClick={() => handleDeleteQuestion(q.ID)}
                          className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                    {selectedSet.Questions?.length === 0 && (
                      <p className="text-center text-gray-500 dark:text-gray-400 py-4">
                        {t("sets_detail_modal_none_found")}
                      </p>
                    )}
                  </ul>
                )}
              </div>
              <form
                onSubmit={handleAddQuestion}
                className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex items-center space-x-3"
              >
                <input
                  type="text"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder={t("sets_detail_modal_add_placeholder")}
                  className="flex-grow px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  required
                />
                <button
                  type="submit"
                  className="p-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-400 dark:disabled:bg-blue-800"
                  disabled={!newQuestion.trim()}
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

// --- Tab: Evaluation Results ---

const EvaluationResultsTab = ({
  onViewDetailsClick,
}: {
  onViewDetailsClick: (result: IEvaluationResult) => void;
}) => {
  const { t } = useTranslation("modelEval");
  const [results, setResults] = useState<IEvaluationResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    result?: IEvaluationResult;
  }>({ isOpen: false });
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchResults = useCallback(async () => {
    try {
      const data = await listEvaluationResults();
      setResults(data);
    } catch (error) {
      console.error("Failed to fetch evaluation results:", error);
      toast.error(t("toast_error_fetch_results"));
    } finally {
      if (loading) setLoading(false);
    }
  }, [loading, t]);

  useEffect(() => {
    fetchResults();
    const interval = setInterval(fetchResults, 10000);
    return () => clearInterval(interval);
  }, [fetchResults]);

  const handleDeleteClick = (result: IEvaluationResult) => {
    setDeleteModalState({ isOpen: true, result: result });
  };

  const performDelete = async () => {
    if (!deleteModalState.result) return;

    setIsDeleting(true);
    try {
      await softDeleteEvaluationResult(deleteModalState.result.ID);
      setResults((prev) =>
        prev.filter((r) => r.ID !== deleteModalState.result?.ID)
      );
      toast.success(
        t("toast_success_delete_result", {
          resultName: deleteModalState.result.Name,
        })
      );
    } catch (error) {
      toast.error(t("toast_eva_error_delete_result"));
    } finally {
      setIsDeleting(false);
      setDeleteModalState({ isOpen: false });
    }
  };

  const totalPages = Math.ceil(results.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentResults = results.slice(startIndex, endIndex);

  const renderLoading = () => (
    <div className="flex justify-center items-center p-20">
      <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
    </div>
  );

  const renderNoResults = () => (
    <div className="text-center py-10 text-gray-500 dark:text-gray-400">
      {t("results_none_found")}
    </div>
  );

  return (
    <>
      <ConfirmationModal
        isOpen={deleteModalState.isOpen}
        onClose={() => setDeleteModalState({ isOpen: false })}
        onConfirm={performDelete}
        isLoading={isDeleting}
        title={t("results_delete_confirm_title")}
        confirmText={t("common:delete")}
        confirmButtonClass="bg-red-600 hover:bg-red-700"
      >
        <p
          dangerouslySetInnerHTML={{
            __html: t("results_delete_confirm_body", {
              resultName: deleteModalState.result?.Name,
            }),
          }}
        />
      </ConfirmationModal>

      <div>
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("results_table_header_name")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("results_table_header_model")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("results_table_header_set")}
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("results_table_header_status")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("results_table_header_date")}
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {t("results_table_header_actions")}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {loading && results.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10">
                    <LoadingSpinner />
                  </td>
                </tr>
              ) : results.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-center py-10 text-gray-500 dark:text-gray-400"
                  >
                    {t("results_none_found")}
                  </td>
                </tr>
              ) : (
                currentResults.map((result) => (
                  <tr
                    key={result.ID}
                    className="group hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900 dark:text-gray-100">
                      {result.Name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                      {result.ModelName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {result.Set?.Name || "N/A"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <StatusBadge status={result.Status} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(result.CreatedAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => onViewDetailsClick(result)}
                          className="text-blue-600 dark:text-blue-400 hover:underline text-sm font-medium"
                        >
                          {t("results_action_view_details")}
                        </button>
                        <button
                          onClick={() => handleDeleteClick(result)}
                          className="p-2 rounded-full hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-500"
                          title={t("results_action_delete_tooltip")}
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-4">
          {loading && results.length === 0
            ? renderLoading()
            : results.length === 0
            ? renderNoResults()
            : currentResults.map((result) => (
                <div
                  key={result.ID}
                  className="p-4 rounded-lg border bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
                >
                  <div className="flex justify-between items-start mb-3">
                    <p className="font-bold text-gray-900 dark:text-gray-100">
                      {result.Name}
                    </p>
                    <StatusBadge status={result.Status} />
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1 mb-4">
                    <p>
                      <strong>{t("results_table_header_model")}:</strong>{" "}
                      {result.ModelName}
                    </p>
                    <p>
                      <strong>{t("results_table_header_set")}:</strong>{" "}
                      {result.Set?.Name || "N/A"}
                    </p>
                    <p>
                      <strong>{t("results_table_header_date")}:</strong>{" "}
                      {new Date(result.CreatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-gray-200 dark:border-gray-700 flex justify-end items-center gap-2">
                    <button
                      onClick={() => handleDeleteClick(result)}
                      className="p-2 rounded-full hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-500"
                      title={t("results_action_delete_tooltip")}
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onViewDetailsClick(result)}
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                    >
                      {t("results_action_view_details")}
                    </button>
                  </div>
                </div>
              ))}
        </div>

        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-4 sm:px-6 py-4 border-t border-gray-200 dark:border-gray-700 gap-4">
            <div
              className="text-sm text-gray-700 dark:text-gray-300"
              dangerouslySetInnerHTML={{
                __html: t("results_pagination_showing", {
                  start: startIndex + 1,
                  end: Math.min(endIndex, results.length),
                  total: results.length,
                }),
              }}
            />
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 rounded border disabled:opacity-50"
              >
                {t("sets_pagination_previous")}
              </button>
              <span className="px-2">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="px-3 py-1 rounded border disabled:opacity-50"
              >
                {t("sets_pagination_next")}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

// --- Modal Components ---

const RunEvaluationModal = ({
  model,
  isOpen,
  onClose,
  onRun,
}: {
  model: OllamaModel | null;
  isOpen: boolean;
  onClose: () => void;
  onRun: () => void;
}) => {
  const { t } = useTranslation("modelEval");
  const [sets, setSets] = useState<IEvaluationSet[]>([]);
  const [selectedSetId, setSelectedSetId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      getEvaluationSets().then(setSets);
    }
  }, [isOpen]);

  const handleRun = async () => {
    if (!model || !selectedSetId) return;
    setIsLoading(true);
    try {
      await runEvaluation({ model_name: model.name, set_id: selectedSetId });
      onRun();
      onClose();
      toast.success(t("toast_success_run_eval"));
    } catch (error) {
      console.error("Failed to run evaluation:", error);
      toast.error(t("toast_error_run_eval"));
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen || !model) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">
            {t("run_modal_title")}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {t("run_modal_model_label")}:{" "}
            <span className="font-semibold text-blue-600 dark:text-blue-400">
              {model.name}
            </span>
          </p>
        </div>
        <div className="p-6 space-y-4">
          <label
            htmlFor="eval-set"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            {t("run_modal_select_set_label")}
          </label>
          <select
            id="eval-set"
            value={selectedSetId || ""}
            onChange={(e) => setSelectedSetId(Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="" disabled>
              {t("run_modal_select_set_placeholder")}
            </option>
            {sets.map((set) => (
              <option key={set.ID} value={set.ID}>
                {set.Name} (
                {t("sets_question_count", {
                  count: set.Questions?.length || 0,
                })}
                )
              </option>
            ))}
          </select>
        </div>
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border rounded-md hover:bg-gray-50 dark:hover:bg-gray-600"
          >
            {t("run_modal_cancel_button")}
          </button>
          <button
            onClick={handleRun}
            disabled={!selectedSetId || isLoading}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-blue-400 dark:disabled:bg-blue-800 flex items-center gap-2"
          >
            {isLoading ? (
              <LoadingSpinner className="w-4 h-4" />
            ) : (
              <PlayCircle className="w-4 h-4" />
            )}
            {t("run_modal_start_button")}
          </button>
        </div>
      </div>
    </div>
  );
};

const ResultDetailsModal = ({
  resultId,
  isOpen,
  onClose,
}: {
  resultId: number | null;
  isOpen: boolean;
  onClose: () => void;
}) => {
  const { t } = useTranslation("modelEval");
  const [result, setResult] = useState<IEvaluationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"list" | "chart">("list");
  const { theme } = useTheme();

  const modelDisplayMapping: { [key: string]: { friendlyName: string } } = {
    "gemma3:4b": { friendlyName: t("model_friendly_name_standard") },
    "nomic-embed-text:latest": { friendlyName: t("model_friendly_name_doc") },
  };

  useEffect(() => {
    if (isOpen && resultId) {
      setLoading(true);
      setViewMode("list");
      getEvaluationResultDetails(resultId)
        .then(setResult)
        .catch((err) => console.error("Failed to fetch result details:", err))
        .finally(() => setLoading(false));
    }
  }, [isOpen, resultId, t]);

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 animate-fade-in print:bg-white print:p-0">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col border border-gray-200 dark:border-gray-700 print:shadow-none print:border-none print:rounded-none print:max-h-full">
        {/* ⭐️⭐️⭐️ [ START: ส่วน Header ที่แก้ไข ] ⭐️⭐️⭐️ */}
        <div className="p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700 print:hidden">
          {loading ? (
            <div className="h-16 w-full bg-gray-200 dark:bg-gray-700 rounded-md animate-pulse"></div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* --- แถวที่ 1: Title และปุ่มปิด (สำหรับ Mobile) --- */}
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100">
                    {t("details_modal_title", {
                      modelName:
                        modelDisplayMapping[result?.ModelName || ""]
                          ?.friendlyName || result?.ModelName,
                      setName: result?.Set?.Name,
                    })}
                  </h3>
                  <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      {t("details_modal_model_label")}:{" "}
                      <span className="font-semibold text-blue-600 dark:text-blue-400">
                        {result?.ModelName}
                      </span>
                    </span>
                    <span>
                      {t("details_modal_set_label")}:{" "}
                      <span className="font-semibold">{result?.Set?.Name}</span>
                    </span>
                    <StatusBadge
                      status={
                        result?.Status || t("details_modal_status_unknown")
                      }
                    />
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 sm:ml-4"
                >
                  <X className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                </button>
              </div>
              {/* --- แถวที่ 2: ปุ่มควบคุม (สำหรับ Mobile) --- */}
              <div className="flex items-center justify-end gap-2">
                <div className="flex items-center rounded-lg bg-gray-100 dark:bg-gray-700 p-1">
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-1.5 rounded-md ${
                      viewMode === "list"
                        ? "bg-white dark:bg-gray-600 shadow-sm"
                        : "text-gray-500"
                    }`}
                    title={t("details_modal_list_view_tooltip")}
                  >
                    <List className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setViewMode("chart")}
                    className={`p-1.5 rounded-md ${
                      viewMode === "chart"
                        ? "bg-white dark:bg-gray-600 shadow-sm"
                        : "text-gray-500"
                    }`}
                    title={t("details_modal_chart_view_tooltip")}
                  >
                    <BarChart2 className="w-5 h-5" />
                  </button>
                </div>
                <button
                  onClick={handlePrint}
                  className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                  title={t("details_modal_print_tooltip")}
                >
                  <Printer className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                </button>
              </div>
            </div>
          )}
        </div>
        {/* ⭐️⭐️⭐️ [ END: ส่วน Header ที่แก้ไข ] ⭐️⭐️⭐️ */}

        <div className="flex-grow p-4 sm:p-6 overflow-y-auto">
          {loading ? (
            <div className="text-center py-20">
              <LoadingSpinner />
            </div>
          ) : (
            <>
              {viewMode === "list" ? (
                <div className="space-y-4">
                  {result?.Responses?.map((response) => (
                    <div
                      key={response.ID}
                      className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                    >
                      <p className="font-semibold text-gray-800 dark:text-gray-200 mb-2">
                        {t("details_modal_question_label")}:{" "}
                        {response.QuestionText}
                      </p>
                      <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-md">
                        <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                          {response.Answer}
                        </p>
                      </div>

                      {/* ⭐️⭐️⭐️ [ START: ส่วนท้ายของการ์ดที่แก้ไข ] ⭐️⭐️⭐️ */}
                      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600 text-xs text-gray-500 dark:text-gray-400 flex flex-col sm:flex-row sm:justify-end sm:items-center gap-2 sm:gap-4">
                        <span className="flex items-center gap-1.5">
                          {t("details_modal_route_label")}:{" "}
                          <span className="font-mono bg-gray-200 dark:bg-gray-600 px-1.5 py-0.5 rounded">
                            {response.Route}
                          </span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          {t("details_modal_score_label")}:{" "}
                          <span className="font-bold">
                            {response.Score}/100
                          </span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          {t("details_modal_time_label")}:{" "}
                          <span className="font-bold">
                            {response.ResponseTime.toFixed(2)}s
                          </span>
                        </span>
                      </div>
                      {/* ⭐️⭐️⭐️ [ END: ส่วนท้ายของการ์ดที่แก้ไข ] ⭐️⭐️⭐️ */}
                    </div>
                  ))}
                </div>
              ) : (
                <ResultChartView
                  data={result?.Responses || []}
                  darkMode={theme === "dark"}
                />
              )}
              {!loading &&
                (!result?.Responses || result.Responses.length === 0) && (
                  <div className="text-center py-20 text-gray-500 dark:text-gray-400">
                    <p>{t("details_modal_none_found")}</p>
                    {result?.Status === "running" && (
                      <p className="mt-2 text-sm">
                        {t("details_modal_still_running")}
                      </p>
                    )}
                  </div>
                )}
            </>
          )}
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex justify-end print:hidden">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border rounded-md hover:bg-gray-50 dark:hover:bg-gray-600"
          >
            {t("details_modal_close_button")}
          </button>
        </div>
      </div>
    </div>
  );
};

// --- Main Page Component ---

const ModelEvaluationPage: React.FC = () => {
  const { t } = useTranslation("modelEval");
  const [activeTab, setActiveTab] = useState<
    "models" | "sets" | "results" | "performance" | "feedback"
  >("models");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [isRunModalOpen, setIsRunModalOpen] = useState(false);
  const [modelToEvaluate, setModelToEvaluate] = useState<OllamaModel | null>(
    null
  );

  const [isResultModalOpen, setIsResultModalOpen] = useState(false);
  const [resultToViewId, setResultToViewId] = useState<number | null>(null);

  const handleEvaluateClick = (model: OllamaModel) => {
    setModelToEvaluate(model);
    setIsRunModalOpen(true);
  };

  const handleViewDetailsClick = (result: IEvaluationResult) => {
    setResultToViewId(result.ID);
    setIsResultModalOpen(true);
  };

  const handleRunComplete = () => {
    setActiveTab("results");
  };

  const tabs = [
    { key: "models", label: t("tab_model_management"), icon: Cpu },
    { key: "sets", label: t("tab_evaluation_sets"), icon: FileText },
    { key: "results", label: t("tab_evaluation_results"), icon: History },
    { key: "performance", label: t("tab_performance_analytics"), icon: Zap },
    { key: "feedback", label: t("tab_feedback_analytics"), icon: HeartPulse },
  ];

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen text-gray-800 dark:text-gray-200 transition-colors duration-300">
      <Headdashbord
        icon={<Brain className="w-7 h-7 text-white" />}
        head={t("header_title")}
        des={t("header_description")}
      />

      <div className="px-3 sm:px-4 md:px-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="border-b border-gray-200 dark:border-gray-700">
            {/* Desktop Navigation */}
            <nav
              className="hidden sm:flex space-x-2 px-4 sm:px-6"
              aria-label="Tabs"
            >
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as any)}
                  className={`flex items-center gap-2 px-3 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.key
                      ? "border-blue-500 text-blue-600 dark:text-blue-400"
                      : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600"
                  }`}
                >
                  <tab.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="md:hidden">{tab.label}</span>
                </button>
              ))}
            </nav>

            {/* Mobile Navigation */}
            <div className="sm:hidden">
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2">
                  {(() => {
                    const currentTab = tabs.find(
                      (tab) => tab.key === activeTab
                    );
                    const IconComponent = currentTab?.icon;
                    return IconComponent ? (
                      <IconComponent className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    ) : null;
                  })()}
                  <span className="font-medium text-blue-600 dark:text-blue-400">
                    {tabs.find((tab) => tab.key === activeTab)?.label}
                  </span>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  {isMobileMenuOpen ? (
                    <X className="w-4 h-4" />
                  ) : (
                    <LayoutGrid className="w-4 h-4" />
                  )}
                </button>
              </div>

              {isMobileMenuOpen && (
                <div className="bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600">
                  {tabs.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => {
                        setActiveTab(tab.key as any);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                        activeTab === tab.key
                          ? "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300"
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
                      }`}
                    >
                      <tab.icon className="w-5 h-5" />
                      <span className="font-medium">{tab.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="p-4 md:p-6">
            {activeTab === "models" && (
              <ModelManagementTab onEvaluateClick={handleEvaluateClick} />
            )}
            {activeTab === "sets" && <EvaluationSetsTab />}
            {activeTab === "results" && (
              <EvaluationResultsTab
                onViewDetailsClick={handleViewDetailsClick}
              />
            )}
            {activeTab === "performance" && <PerformanceAnalyticsTab />}
            {activeTab === "feedback" && <FeedbackAnalyticsTab />}
          </div>
        </div>
      </div>

      <RunEvaluationModal
        model={modelToEvaluate}
        isOpen={isRunModalOpen}
        onClose={() => setIsRunModalOpen(false)}
        onRun={handleRunComplete}
      />
      <ResultDetailsModal
        resultId={resultToViewId}
        isOpen={isResultModalOpen}
        onClose={() => setIsResultModalOpen(false)}
      />
    </div>
  );
};

export default ModelEvaluationPage;
