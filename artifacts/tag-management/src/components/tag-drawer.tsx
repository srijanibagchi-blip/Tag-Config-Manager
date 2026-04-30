import React, { useState, useEffect } from "react";
import { X, Plus, Trash2, ShieldCheck, Building2, ChevronDown, ChevronRight, Globe } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useTagsManager } from "@/hooks/use-tags-manager";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Tag, RegionConfig, TaskConfig, DefaultConfig } from "@workspace/api-client-react";

interface TagDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  tag?: Tag | null;
}

const REGIONS = ["North", "South", "East", "West", "Central"];

const TASK_TYPES: { key: string; label: string }[] = [
  { key: "recovery", label: "Recovery" },
  { key: "club", label: "Club" },
  { key: "revisit", label: "Revisit" },
  { key: "loan", label: "Loan" },
  { key: "swipe", label: "Swipe" },
  { key: "speaker", label: "Speaker" },
  { key: "merchantKyc", label: "Merchant KYC" },
  { key: "goldLoan", label: "Gold Loan" },
  { key: "replaceQr", label: "Replace QR" },
  { key: "interestAccount", label: "Interest Account" },
  { key: "speakerReplacement", label: "Speaker Replacement" },
  { key: "diyOnboarding", label: "DIY Onboarding" },
  { key: "retentionRevisit", label: "Retention Revisit" },
  { key: "speakerReturn", label: "Speaker Return" },
  { key: "bharatswipeReturn", label: "BharatSwipe Return" },
  { key: "bharatpeOneReturn", label: "BharatPe One Return" },
  { key: "documentCollection", label: "Document Collection" },
  { key: "cpv", label: "CPV" },
  { key: "beatVisit", label: "Beat Visit" },
];

function defaultTasks(): TaskConfig[] {
  return TASK_TYPES.map((t) => ({ taskType: t.key, visibility: true, assignment: true, capping: 50 }));
}

function ensureTasksComplete(tasks: TaskConfig[] | undefined): TaskConfig[] {
  const existing = new Map((tasks || []).map((t) => [t.taskType, t]));
  return TASK_TYPES.map((t) => existing.get(t.key) || { taskType: t.key, visibility: true, assignment: true, capping: 50 });
}

function ToggleCell({
  checked,
  onChange,
  activeColor = "text-emerald-600",
  disabled = false,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  activeColor?: string;
  disabled?: boolean;
}) {
  return (
    <div className={`flex items-center justify-center gap-1.5 ${disabled ? "opacity-40" : ""}`}>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} />
      <span className={`text-xs font-semibold w-7 ${checked ? activeColor : "text-muted-foreground"}`}>
        {checked ? "ON" : "OFF"}
      </span>
    </div>
  );
}

function TaskTable({
  tasks,
  onChange,
}: {
  tasks: TaskConfig[];
  onChange: (updated: TaskConfig[]) => void;
}) {
  const handleToggle = (taskType: string, field: "visibility" | "assignment", value: boolean) => {
    onChange(tasks.map((t) => {
      if (t.taskType !== taskType) return t;
      if (field === "visibility") {
        // When visibility is turned off, force assignment off and capping to 0
        return value
          ? { ...t, visibility: true }
          : { ...t, visibility: false, assignment: false, capping: 0 };
      }
      return { ...t, assignment: value };
    }));
  };
  const handleCapping = (taskType: string, value: number) => {
    onChange(tasks.map((t) => (t.taskType === taskType ? { ...t, capping: value } : t)));
  };

  const visibleCount = tasks.filter((t) => t.visibility).length;
  const assignedCount = tasks.filter((t) => t.assignment).length;

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      {/* Table Header */}
      <div className="grid grid-cols-12 gap-2 px-4 py-2 bg-muted/60 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        <div className="col-span-4">Task</div>
        <div className="col-span-3 text-center">Visibility</div>
        <div className="col-span-3 text-center">Assignment</div>
        <div className="col-span-2 text-center">Capping</div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-border/60 max-h-[380px] overflow-y-auto">
        {tasks.map((task) => {
          const taskMeta = TASK_TYPES.find((t) => t.key === task.taskType);
          return (
            <div
              key={task.taskType}
              className="grid grid-cols-12 gap-2 px-4 py-2.5 items-center hover:bg-muted/20 transition-colors"
            >
              <div className="col-span-4">
                <span className="text-sm font-medium text-foreground">{taskMeta?.label || task.taskType}</span>
              </div>
              <div className="col-span-3">
                <ToggleCell
                  checked={task.visibility}
                  onChange={(v) => handleToggle(task.taskType, "visibility", v)}
                  activeColor="text-emerald-600"
                />
              </div>
              <div className="col-span-3">
                <ToggleCell
                  checked={task.visibility && (task.assignment ?? true)}
                  onChange={(v) => handleToggle(task.taskType, "assignment", v)}
                  activeColor="text-blue-600"
                  disabled={!task.visibility}
                />
              </div>
              <div className="col-span-2 flex justify-center">
                <Input
                  type="number"
                  min="0"
                  max="9999"
                  value={task.capping}
                  onChange={(e) => handleCapping(task.taskType, parseInt(e.target.value) || 0)}
                  disabled={!task.visibility}
                  className="h-7 text-sm text-center w-16 focus-visible:ring-primary disabled:opacity-40"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer quick actions */}
      <div className="flex items-center justify-between px-4 py-2 bg-muted/30 border-t border-border/60">
        <span className="text-xs text-muted-foreground">
          {visibleCount}/{tasks.length} visible · {assignedCount}/{tasks.length} assigned
        </span>
        <div className="flex gap-4">
          <span className="text-xs text-muted-foreground font-medium">Visibility:</span>
          <button
            type="button"
            className="text-xs text-emerald-600 hover:underline"
            onClick={() => onChange(tasks.map((t) => ({ ...t, visibility: true })))}
          >
            All On
          </button>
          <button
            type="button"
            className="text-xs text-muted-foreground hover:underline"
            onClick={() => onChange(tasks.map((t) => ({ ...t, visibility: false, assignment: false, capping: 0 })))}
          >
            All Off
          </button>
          <span className="text-xs text-muted-foreground font-medium ml-2">Assignment:</span>
          <button
            type="button"
            className="text-xs text-blue-600 hover:underline"
            onClick={() => onChange(tasks.map((t) => (t.visibility ? { ...t, assignment: true } : t)))}
          >
            All On
          </button>
          <button
            type="button"
            className="text-xs text-muted-foreground hover:underline"
            onClick={() => onChange(tasks.map((t) => ({ ...t, assignment: false })))}
          >
            All Off
          </button>
        </div>
      </div>
    </div>
  );
}

function RegionCard({
  config,
  index,
  onUpdate,
  onRemove,
}: {
  config: RegionConfig;
  index: number;
  onUpdate: (index: number, updated: RegionConfig) => void;
  onRemove: (index: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const tasks = ensureTasksComplete(config.tasks);
  const visibleCount = tasks.filter((t) => t.visibility).length;

  return (
    <div className="border border-border rounded-lg bg-card shadow-sm overflow-hidden">
      <div
        className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors select-none"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="flex items-center gap-3">
          <span className="text-muted-foreground">
            {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </span>
          <select
            value={config.region}
            onChange={(e) => { e.stopPropagation(); onUpdate(index, { ...config, region: e.target.value }); }}
            onClick={(e) => e.stopPropagation()}
            className="text-sm font-semibold bg-transparent border-none outline-none cursor-pointer text-foreground"
          >
            <option value="All Regions">All Regions</option>
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
            {visibleCount}/{tasks.length} tasks visible
          </span>
        </div>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onRemove(index); }}
          className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded"
          title="Remove region"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {expanded && (
        <div className="border-t border-border">
          <TaskTable
            tasks={tasks}
            onChange={(updated) => onUpdate(index, { ...config, tasks: updated })}
          />
        </div>
      )}
    </div>
  );
}

export function TagDrawer({ isOpen, onClose, tag }: TagDrawerProps) {
  const isEditing = !!tag;
  const { createTag, updateTag, addUsers } = useTagsManager();

  const [tagName, setTagName] = useState("");
  const [tagIdentifier, setTagIdentifier] = useState("");
  const [description, setDescription] = useState("");
  const [defaultConfig, setDefaultConfig] = useState<DefaultConfig>({ tasks: defaultTasks() });
  const [defaultExpanded, setDefaultExpanded] = useState(true);
  const [regionConfigs, setRegionConfigs] = useState<RegionConfig[]>([]);
  const [manualUserIds, setManualUserIds] = useState("");

  useEffect(() => {
    if (isOpen) {
      if (tag) {
        setTagName(tag.tagName);
        setTagIdentifier(tag.tagIdentifier);
        setDescription(tag.description || "");
        const dc = tag.defaultConfig as DefaultConfig | undefined;
        setDefaultConfig({ tasks: ensureTasksComplete(dc?.tasks) });
        const configs = (tag.regionConfigs || []) as RegionConfig[];
        setRegionConfigs(configs.map((c) => ({ ...c, tasks: ensureTasksComplete(c.tasks) })));
      } else {
        setTagName("");
        setTagIdentifier("");
        setDescription("");
        setDefaultConfig({ tasks: defaultTasks() });
        setDefaultExpanded(true);
        setRegionConfigs([]);
        setManualUserIds("");
      }
    }
  }, [isOpen, tag]);

  const handleAddRegion = () => {
    const used = new Set(regionConfigs.map((rc) => rc.region));
    const available = REGIONS.find((r) => !used.has(r)) || REGIONS[0];
    setRegionConfigs([...regionConfigs, { region: available, tasks: ensureTasksComplete(defaultConfig.tasks) }]);
  };

  const handleUpdateRegion = (index: number, updated: RegionConfig) => {
    const newConfigs = [...regionConfigs];
    newConfigs[index] = updated;
    setRegionConfigs(newConfigs);
  };

  const handleRemoveRegion = (index: number) => {
    setRegionConfigs(regionConfigs.filter((_, i) => i !== index));
  };

  const handleSubmit = async (submitForApproval: boolean) => {
    if (!tagName || !tagIdentifier) return;
    const payload = { tagName, tagIdentifier, description, defaultConfig, regionConfigs, submitForApproval };

    if (isEditing) {
      updateTag.mutate({ tagId: tag.id, data: payload }, { onSuccess: onClose });
    } else {
      createTag.mutate(
        { data: payload },
        {
          onSuccess: (newTag) => {
            if (manualUserIds.trim()) {
              const userIds = manualUserIds.split(",").map((id) => id.trim()).filter(Boolean);
              if (userIds.length > 0) {
                addUsers.mutate({ tagId: newTag.id, data: { userIds, region: REGIONS[0] } });
              }
            }
            onClose();
          },
        }
      );
    }
  };

  const isPending = createTag.isPending || updateTag.isPending;
  const isDisabled = isPending || !tagName || !tagIdentifier;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 right-0 w-full md:w-[740px] lg:w-[820px] bg-card z-50 flex flex-col border-l border-border shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  {isEditing ? "Edit Tag Configuration" : "Create New Tag"}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Configure tag details, default task settings, and per-region overrides
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full">
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8">

              {/* Basic Info */}
              <section className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-border text-primary font-semibold text-sm">
                  <ShieldCheck className="w-4 h-4" />
                  Basic Information
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="tagName">Tag Name <span className="text-destructive">*</span></Label>
                    <Input
                      id="tagName"
                      value={tagName}
                      onChange={(e) => setTagName(e.target.value)}
                      placeholder="e.g. High Value Merchant"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tagIdentifier">Unique Identifier <span className="text-destructive">*</span></Label>
                    <Input
                      id="tagIdentifier"
                      value={tagIdentifier}
                      onChange={(e) => setTagIdentifier(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))}
                      placeholder="e.g. HVM_2024"
                      disabled={isEditing}
                      className="font-mono text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the purpose of this tag..."
                    className="resize-none h-16"
                  />
                </div>
              </section>

              {/* Default Configuration */}
              <section className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-border">
                  <div className="flex items-center gap-2 text-primary font-semibold text-sm">
                    <Globe className="w-4 h-4" />
                    Default Configuration
                  </div>
                  <button
                    type="button"
                    onClick={() => setDefaultExpanded((v) => !v)}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {defaultExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    {defaultExpanded ? "Collapse" : "Expand"}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground -mt-1">
                  Applies to all regions unless overridden by a region-specific configuration below.
                </p>

                {defaultExpanded && (
                  <TaskTable
                    tasks={ensureTasksComplete(defaultConfig.tasks)}
                    onChange={(updated) => setDefaultConfig({ tasks: updated })}
                  />
                )}

                {!defaultExpanded && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground px-3 py-2 bg-muted/40 rounded-lg border border-dashed border-border">
                    <Globe className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {defaultConfig.tasks.filter((t) => t.visibility).length}/{defaultConfig.tasks.length} tasks enabled globally
                    </span>
                  </div>
                )}
              </section>

              {/* Region-specific Overrides */}
              <section className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-border">
                  <div className="flex items-center gap-2 text-primary font-semibold text-sm">
                    <Building2 className="w-4 h-4" />
                    Region-specific Overrides
                    {regionConfigs.length > 0 && (
                      <span className="text-xs font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                        {regionConfigs.length} region{regionConfigs.length !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                  <Button variant="outline" size="sm" onClick={handleAddRegion} className="h-8 text-xs">
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Region
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground -mt-1">
                  Optional. Override task visibility and capping for specific regions.
                </p>

                {regionConfigs.length === 0 && (
                  <div className="text-center py-6 text-muted-foreground text-sm border border-dashed border-border rounded-lg bg-muted/20">
                    No region overrides configured. The default settings above will apply everywhere.
                  </div>
                )}

                <div className="space-y-3">
                  {regionConfigs.map((config, index) => (
                    <RegionCard
                      key={index}
                      config={config}
                      index={index}
                      onUpdate={handleUpdateRegion}
                      onRemove={handleRemoveRegion}
                    />
                  ))}
                </div>
              </section>

              {/* User mapping (create only) */}
              {!isEditing && (
                <section className="space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-border text-primary font-semibold text-sm">
                    <ShieldCheck className="w-4 h-4" />
                    Initial User Mapping (Optional)
                  </div>
                  <Tabs defaultValue="manual" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 mb-4">
                      <TabsTrigger value="manual">Manual Entry</TabsTrigger>
                      <TabsTrigger value="bulk" disabled>Bulk Upload (After Save)</TabsTrigger>
                    </TabsList>
                    <TabsContent value="manual" className="space-y-3">
                      <div className="space-y-1.5">
                        <Label>User IDs (comma separated)</Label>
                        <Textarea
                          value={manualUserIds}
                          onChange={(e) => setManualUserIds(e.target.value)}
                          placeholder="e.g. USR001, USR002, 12345"
                          className="h-20 resize-none"
                        />
                      </div>
                    </TabsContent>
                  </Tabs>
                </section>
              )}
            </div>

            {/* Footer */}
            <div className="shrink-0 px-6 py-4 border-t border-border bg-muted/30 flex justify-end gap-3">
              <Button variant="outline" onClick={onClose} disabled={isPending}>
                Cancel
              </Button>
              <Button
                variant="secondary"
                onClick={() => handleSubmit(false)}
                disabled={isDisabled}
              >
                Save as Draft
              </Button>
              <Button
                onClick={() => handleSubmit(true)}
                disabled={isDisabled}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {isEditing ? "Submit Changes" : "Submit for Approval"}
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
