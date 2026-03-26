import React, { useState } from "react";
import { X, Search, UserMinus, FileSpreadsheet } from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useGetTagUsers } from "@workspace/api-client-react";
import { useTagsManager } from "@/hooks/use-tags-manager";
import { CSVUploader } from "./csv-uploader";
import { format } from "date-fns";

interface ManageUsersModalProps {
  tagId: number | null;
  tagName: string;
  onClose: () => void;
}

export function ManageUsersModal({ tagId, tagName, onClose }: ManageUsersModalProps) {
  const [activeTab, setActiveTab] = useState("list");
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [manualUserIds, setManualUserIds] = useState("");
  const [manualRegion, setManualRegion] = useState("North");
  
  const { addUsers, removeUsers } = useTagsManager();

  // Fetch mapped users
  const { data, isLoading } = useGetTagUsers(
    tagId || 0,
    { page: 1, limit: 100 },
    { query: { enabled: !!tagId } }
  );

  const handleSelectAll = (checked: boolean) => {
    if (checked && data?.users) {
      setSelectedUsers(data.users.map(u => u.userId));
    } else {
      setSelectedUsers([]);
    }
  };

  const handleSelectOne = (userId: string, checked: boolean) => {
    if (checked) {
      setSelectedUsers(prev => [...prev, userId]);
    } else {
      setSelectedUsers(prev => prev.filter(id => id !== userId));
    }
  };

  const handleBulkRemove = () => {
    if (tagId && selectedUsers.length > 0) {
      removeUsers.mutate(
        { tagId, data: { userIds: selectedUsers } },
        { onSuccess: () => setSelectedUsers([]) }
      );
    }
  };

  const handleManualAdd = () => {
    if (tagId && manualUserIds.trim()) {
      const userIds = manualUserIds.split(",").map(id => id.trim()).filter(id => id);
      if (userIds.length > 0) {
        addUsers.mutate(
          { tagId, data: { userIds, region: manualRegion } },
          { onSuccess: () => {
            setManualUserIds("");
            setActiveTab("list");
          }}
        );
      }
    }
  };

  return (
    <Dialog open={!!tagId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden bg-background">
        <DialogHeader className="p-6 pb-4 border-b border-border bg-muted/30">
          <DialogTitle className="text-xl font-display text-foreground flex items-center gap-2">
            Manage Users
            <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md font-medium">
              {tagName}
            </span>
          </DialogTitle>
          <DialogDescription>
            Add, remove, or review users mapped to this tag.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full h-full flex flex-col">
            <div className="px-6 pt-4 border-b border-border">
              <TabsList className="w-full justify-start h-auto p-0 bg-transparent gap-6">
                <TabsTrigger 
                  value="list" 
                  className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3 font-medium"
                >
                  Mapped Users {data?.total !== undefined ? `(${data.total})` : ''}
                </TabsTrigger>
                <TabsTrigger 
                  value="add" 
                  className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3 font-medium"
                >
                  Add Users (Manual)
                </TabsTrigger>
                <TabsTrigger 
                  value="upload" 
                  className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3 font-medium"
                >
                  Bulk Upload CSV
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-secondary/20">
              
              {/* LIST TAB */}
              <TabsContent value="list" className="m-0 h-full flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input placeholder="Search users..." className="pl-9 bg-card h-9" />
                  </div>
                  {selectedUsers.length > 0 && (
                    <Button variant="destructive" size="sm" onClick={handleBulkRemove} className="shadow-sm">
                      <UserMinus className="w-4 h-4 mr-2" />
                      Remove {selectedUsers.length} Selected
                    </Button>
                  )}
                </div>

                <div className="bg-card border border-border rounded-xl shadow-sm flex-1 overflow-hidden flex flex-col">
                  {isLoading ? (
                    <div className="flex-1 flex items-center justify-center text-muted-foreground p-8">Loading users...</div>
                  ) : !data?.users || data.users.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-12">
                      <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-3">
                        <UserMinus className="w-6 h-6 opacity-50" />
                      </div>
                      <p>No users mapped to this tag yet.</p>
                      <Button variant="link" className="mt-2 text-primary" onClick={() => setActiveTab("add")}>
                        Add users now
                      </Button>
                    </div>
                  ) : (
                    <div className="overflow-y-auto flex-1">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-muted/50 sticky top-0 z-10 border-b border-border shadow-sm">
                          <tr>
                            <th className="px-4 py-3 w-12 text-center">
                              <Checkbox 
                                checked={selectedUsers.length === data.users.length && data.users.length > 0}
                                onCheckedChange={handleSelectAll}
                              />
                            </th>
                            <th className="px-4 py-3 font-semibold text-muted-foreground uppercase text-xs tracking-wider">User ID</th>
                            <th className="px-4 py-3 font-semibold text-muted-foreground uppercase text-xs tracking-wider">Name</th>
                            <th className="px-4 py-3 font-semibold text-muted-foreground uppercase text-xs tracking-wider">Region</th>
                            <th className="px-4 py-3 font-semibold text-muted-foreground uppercase text-xs tracking-wider">Added On</th>
                            <th className="px-4 py-3 font-semibold text-muted-foreground uppercase text-xs tracking-wider text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {data.users.map((u) => (
                            <tr key={u.id} className={`hover:bg-muted/30 transition-colors ${selectedUsers.includes(u.userId) ? "bg-primary/5" : ""}`}>
                              <td className="px-4 py-3 text-center">
                                <Checkbox 
                                  checked={selectedUsers.includes(u.userId)}
                                  onCheckedChange={(c) => handleSelectOne(u.userId, !!c)}
                                />
                              </td>
                              <td className="px-4 py-3 font-mono text-xs">{u.userId}</td>
                              <td className="px-4 py-3 font-medium text-foreground">{u.name}</td>
                              <td className="px-4 py-3">
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-secondary text-secondary-foreground border border-border">
                                  {u.region}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-muted-foreground">
                                {format(new Date(u.addedAt), 'MMM dd, yyyy')}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 px-2"
                                  onClick={() => removeUsers.mutate({ tagId: tagId!, data: { userIds: [u.userId] }})}
                                >
                                  Remove
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* ADD TAB */}
              <TabsContent value="add" className="m-0 max-w-2xl mx-auto mt-6">
                <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-6">
                  <div>
                    <h3 className="text-lg font-medium text-foreground">Manual Assignment</h3>
                    <p className="text-sm text-muted-foreground">Enter User IDs separated by commas to assign them directly.</p>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">User IDs</label>
                      <Textarea 
                        placeholder="e.g. USR-001, USR-002, 12345" 
                        className="h-32 focus-visible:ring-primary"
                        value={manualUserIds}
                        onChange={(e) => setManualUserIds(e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-2 w-full md:w-1/2">
                      <label className="text-sm font-medium">Target Region</label>
                      <select 
                        value={manualRegion}
                        onChange={(e) => setManualRegion(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <option value="North">North</option>
                        <option value="South">South</option>
                        <option value="East">East</option>
                        <option value="West">West</option>
                        <option value="Central">Central</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border flex justify-end">
                    <Button 
                      onClick={handleManualAdd} 
                      disabled={!manualUserIds.trim() || addUsers.isPending}
                      className="bg-primary hover:bg-primary/90"
                    >
                      {addUsers.isPending ? "Adding..." : "Add Users"}
                    </Button>
                  </div>
                </div>
              </TabsContent>

              {/* UPLOAD TAB */}
              <TabsContent value="upload" className="m-0 max-w-2xl mx-auto mt-6">
                <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                  {tagId && <CSVUploader tagId={tagId} onSuccess={() => setActiveTab("list")} />}
                </div>
              </TabsContent>

            </div>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
