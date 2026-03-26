import React, { useState, useEffect } from "react";
import { X, Plus, Trash2, ShieldCheck, Building2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useTagsManager } from "@/hooks/use-tags-manager";
import { CSVUploader } from "./csv-uploader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Tag, RegionConfig } from "@workspace/api-client-react";

interface TagDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  tag?: Tag | null;
}

const REGIONS = ["North", "South", "East", "West", "Central"];

export function TagDrawer({ isOpen, onClose, tag }: TagDrawerProps) {
  const isEditing = !!tag;
  const { createTag, updateTag, addUsers } = useTagsManager();
  
  // Form State
  const [tagName, setTagName] = useState("");
  const [tagIdentifier, setTagIdentifier] = useState("");
  const [description, setDescription] = useState("");
  const [regionConfigs, setRegionConfigs] = useState<RegionConfig[]>([]);
  
  // Users state (for manual add during create)
  const [manualUserIds, setManualUserIds] = useState("");
  const [manualRegion, setManualRegion] = useState(REGIONS[0]);

  useEffect(() => {
    if (isOpen) {
      if (tag) {
        setTagName(tag.tagName);
        setTagIdentifier(tag.tagIdentifier);
        setDescription(tag.description || "");
        setRegionConfigs(tag.regionConfigs || []);
      } else {
        setTagName("");
        setTagIdentifier("");
        setDescription("");
        setRegionConfigs([{ region: "All Regions", taskVisibility: true, taskCapping: 100 }]);
        setManualUserIds("");
      }
    }
  }, [isOpen, tag]);

  const handleAddRegion = () => {
    const available = REGIONS.find(r => !regionConfigs.some(rc => rc.region === r));
    if (available) {
      setRegionConfigs([...regionConfigs, { region: available, taskVisibility: true, taskCapping: 50 }]);
    }
  };

  const handleUpdateRegion = (index: number, field: keyof RegionConfig, value: any) => {
    const newConfigs = [...regionConfigs];
    newConfigs[index] = { ...newConfigs[index], [field]: value };
    setRegionConfigs(newConfigs);
  };

  const handleRemoveRegion = (index: number) => {
    const newConfigs = [...regionConfigs];
    newConfigs.splice(index, 1);
    setRegionConfigs(newConfigs);
  };

  const handleSubmit = async (submitForApproval: boolean) => {
    if (!tagName || !tagIdentifier || regionConfigs.length === 0) return;

    const payload = {
      tagName,
      tagIdentifier,
      description,
      regionConfigs,
      submitForApproval
    };

    if (isEditing) {
      updateTag.mutate(
        { tagId: tag.id, data: payload },
        { onSuccess: onClose }
      );
    } else {
      createTag.mutate(
        { data: payload },
        { 
          onSuccess: (newTag) => {
            // Process manual users if provided
            if (manualUserIds.trim()) {
              const userIds = manualUserIds.split(",").map(id => id.trim()).filter(id => id);
              if (userIds.length > 0) {
                addUsers.mutate({ tagId: newTag.id, data: { userIds, region: manualRegion } });
              }
            }
            onClose();
          } 
        }
      );
    }
  };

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
            initial={{ x: "100%", boxShadow: "-20px 0 25px -5px rgba(0, 0, 0, 0)" }}
            animate={{ x: 0, boxShadow: "-20px 0 25px -5px rgba(0, 0, 0, 0.1)" }}
            exit={{ x: "100%", boxShadow: "-20px 0 25px -5px rgba(0, 0, 0, 0)" }}
            transition={{ type: "spring", damping: 25, stiffness: 20 }}
            className="fixed inset-y-0 right-0 w-full md:w-[600px] lg:w-[700px] bg-card z-50 flex flex-col border-l border-border"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-border bg-muted/30">
              <div>
                <h2 className="text-xl font-display font-bold text-foreground">
                  {isEditing ? "Edit Tag Configuration" : "Create New Tag"}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Define tag details and geographic constraints
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-black/5">
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              
              {/* Basic Details */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4 text-primary font-medium border-b pb-2">
                  <ShieldCheck className="w-5 h-5" />
                  <h3>Basic Information</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tagName">Tag Name <span className="text-destructive">*</span></Label>
                    <Input 
                      id="tagName" 
                      value={tagName} 
                      onChange={(e) => setTagName(e.target.value)} 
                      placeholder="e.g. High Value Merchant"
                      className="focus-visible:ring-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tagIdentifier">Unique Identifier <span className="text-destructive">*</span></Label>
                    <Input 
                      id="tagIdentifier" 
                      value={tagIdentifier} 
                      onChange={(e) => setTagIdentifier(e.target.value)} 
                      placeholder="e.g. HVM_2024"
                      disabled={isEditing}
                      className="focus-visible:ring-primary font-mono text-sm bg-muted/50"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea 
                    id="description" 
                    value={description} 
                    onChange={(e) => setDescription(e.target.value)} 
                    placeholder="Describe the purpose of this tag..."
                    className="resize-none h-20 focus-visible:ring-primary"
                  />
                </div>
              </div>

              {/* Region Configurations */}
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-4 border-b pb-2">
                  <div className="flex items-center gap-2 text-primary font-medium">
                    <Building2 className="w-5 h-5" />
                    <h3>Region Configurations</h3>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleAddRegion} className="h-8">
                    <Plus className="w-4 h-4 mr-1" /> Add Region
                  </Button>
                </div>

                <div className="enterprise-section space-y-4">
                  {regionConfigs.length === 0 && (
                    <div className="text-center py-6 text-muted-foreground text-sm">
                      No regions configured. Add at least one region.
                    </div>
                  )}
                  
                  {regionConfigs.map((config, index) => (
                    <div key={index} className="bg-card border rounded-lg p-4 shadow-sm relative group hover:shadow-md transition-shadow">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 transition-opacity"
                        onClick={() => handleRemoveRegion(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                        <div className="md:col-span-4 space-y-1.5">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wider">Region</Label>
                          <select 
                            value={config.region}
                            onChange={(e) => handleUpdateRegion(index, "region", e.target.value)}
                            className="w-full flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          >
                            <option value="All Regions">All Regions</option>
                            {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                          </select>
                        </div>
                        
                        <div className="md:col-span-4 space-y-1.5 flex flex-col items-start md:items-center">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wider">Task Visibility</Label>
                          <div className="flex items-center h-9">
                            <Switch 
                              checked={config.taskVisibility}
                              onCheckedChange={(checked) => handleUpdateRegion(index, "taskVisibility", checked)}
                            />
                            <span className="ml-2 text-sm font-medium">
                              {config.taskVisibility ? "ON" : "OFF"}
                            </span>
                          </div>
                        </div>

                        <div className="md:col-span-4 space-y-1.5">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wider">Task Capping</Label>
                          <Input 
                            type="number" 
                            min="0"
                            value={config.taskCapping}
                            onChange={(e) => handleUpdateRegion(index, "taskCapping", parseInt(e.target.value) || 0)}
                            className="h-9 focus-visible:ring-primary"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Assign Users Section - Simplified for Create flow */}
              {!isEditing && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-4 text-primary font-medium border-b pb-2">
                    <ShieldCheck className="w-5 h-5" />
                    <h3>Initial User Mapping (Optional)</h3>
                  </div>
                  
                  <Tabs defaultValue="manual" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 mb-4">
                      <TabsTrigger value="manual">Manual Entry</TabsTrigger>
                      <TabsTrigger value="bulk" disabled>Bulk Upload (After Save)</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="manual" className="space-y-4 enterprise-section">
                      <div className="space-y-2">
                        <Label>User IDs (Comma separated)</Label>
                        <Textarea 
                          value={manualUserIds}
                          onChange={(e) => setManualUserIds(e.target.value)}
                          placeholder="e.g. USR001, USR002"
                          className="h-24 bg-card"
                        />
                      </div>
                      <div className="space-y-2 w-1/2">
                        <Label>Map to Region</Label>
                        <select 
                          value={manualRegion}
                          onChange={(e) => setManualRegion(e.target.value)}
                          className="w-full flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              )}

            </div>

            {/* Footer Actions */}
            <div className="p-6 border-t border-border bg-muted/30 flex justify-end gap-3">
              <Button variant="outline" onClick={onClose} disabled={createTag.isPending || updateTag.isPending}>
                Cancel
              </Button>
              <Button 
                variant="secondary" 
                onClick={() => handleSubmit(false)}
                disabled={createTag.isPending || updateTag.isPending || !tagName || !tagIdentifier}
                className="bg-slate-200 hover:bg-slate-300 text-slate-800"
              >
                Save as Draft
              </Button>
              <Button 
                onClick={() => handleSubmit(true)}
                disabled={createTag.isPending || updateTag.isPending || !tagName || !tagIdentifier}
                className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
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
