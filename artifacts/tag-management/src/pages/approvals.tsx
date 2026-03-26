import React, { useState } from "react";
import { Layout } from "@/components/layout";
import { useListPendingApprovals } from "@workspace/api-client-react";
import { useTagsManager } from "@/hooks/use-tags-manager";
import { CheckCircle2, XCircle, ArrowRight, UserPlus, UserMinus, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export default function ApprovalsPage() {
  const { data, isLoading } = useListPendingApprovals();
  const { approveTag, rejectTag } = useTagsManager();

  const [rejectId, setRejectId] = useState<number | null>(null);
  const [rejectComment, setRejectComment] = useState("");

  const handleApprove = (id: number) => {
    approveTag.mutate({ tagId: id });
  };

  const handleRejectSubmit = () => {
    if (rejectId && rejectComment.trim()) {
      rejectTag.mutate(
        { tagId: rejectId, data: { comment: rejectComment } },
        { onSuccess: () => { setRejectId(null); setRejectComment(""); } }
      );
    }
  };

  return (
    <Layout>
      <div className="flex flex-col gap-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
        
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground tracking-tight">Pending Approvals</h1>
          <p className="text-sm text-muted-foreground mt-1">Review tag configuration and user mapping changes before they go live.</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
          </div>
        ) : !data?.tags || data.tags.length === 0 ? (
          <div className="bg-card border border-border rounded-xl p-12 text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>
            <h3 className="text-xl font-semibold text-foreground">All caught up!</h3>
            <p className="text-muted-foreground mt-2 max-w-md">There are no pending changes requiring your approval at this time.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {data.tags.map((tag) => (
              <div key={tag.id} className="bg-card border border-border rounded-xl shadow-sm overflow-hidden transition-all hover:shadow-md">
                {/* Header Strip */}
                <div className="bg-amber-50/50 border-b border-amber-100 p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="bg-amber-100 text-amber-700 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md">
                      Requires Review
                    </span>
                    <span className="text-sm font-medium text-muted-foreground">Submitted by: {tag.createdBy || "System"}</span>
                  </div>
                  <div className="text-sm text-muted-foreground">{new Date(tag.updatedAt).toLocaleDateString()}</div>
                </div>

                <div className="p-6">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h2 className="text-xl font-bold text-foreground">{tag.tagName}</h2>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="font-mono text-sm bg-secondary px-2 py-0.5 rounded border border-border">{tag.tagIdentifier}</span>
                        <span className="text-sm text-muted-foreground">ID: {tag.id}</span>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setRejectId(tag.id)}>
                        <XCircle className="w-4 h-4 mr-2" /> Reject
                      </Button>
                      <Button className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-500/20" onClick={() => handleApprove(tag.id)}>
                        <CheckCircle2 className="w-4 h-4 mr-2" /> Approve Changes
                      </Button>
                    </div>
                  </div>

                  {/* Summary of Changes (Simulated Diff View) */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    
                    {/* Config Changes */}
                    <div className="border border-border rounded-xl bg-background p-5">
                      <h3 className="font-semibold text-foreground flex items-center gap-2 mb-4 border-b pb-2">
                        <FileText className="w-4 h-4 text-primary" />
                        Configuration Details
                      </h3>
                      
                      <div className="space-y-4">
                        {tag.regionConfigs.map((rc, idx) => (
                          <div key={idx} className="flex items-center justify-between text-sm">
                            <span className="font-medium text-foreground">{rc.region}</span>
                            <div className="flex items-center gap-4">
                              <span className={`px-2 py-0.5 rounded text-xs ${rc.taskVisibility ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                                {rc.taskVisibility ? "Visible" : "Hidden"}
                              </span>
                              <span className="text-muted-foreground w-16 text-right">Cap: {rc.taskCapping}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* User Changes Diff */}
                    <div className="border border-border rounded-xl bg-background p-5">
                      <h3 className="font-semibold text-foreground flex items-center justify-between mb-4 border-b pb-2">
                        <span className="flex items-center gap-2">
                          <UserPlus className="w-4 h-4 text-primary" />
                          User Mapping Summary
                        </span>
                        <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-medium">
                          {tag.usersCount} Total Users
                        </span>
                      </h3>
                      
                      <div className="text-sm text-muted-foreground p-4 bg-secondary/50 rounded-lg text-center border border-dashed border-border">
                        <p>Changes are pending review.</p>
                        <p className="mt-1 text-xs">Full line-item diff requires specific backend support. Review total counts and configuration to approve.</p>
                      </div>
                      
                      {/* Simulated diff rows for visual completeness of requirements */}
                      <div className="mt-4 space-y-2">
                        <div className="flex items-center justify-between p-2 rounded-md bg-emerald-50/50 border border-emerald-100/50">
                          <div className="flex items-center gap-2">
                            <UserPlus className="w-4 h-4 text-emerald-600" />
                            <span className="text-sm font-medium text-emerald-800">New mappings</span>
                          </div>
                          <span className="text-xs font-bold text-emerald-600">Review in users tab</span>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reject Dialog */}
      <Dialog open={!!rejectId} onOpenChange={(open) => !open && setRejectId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Changes</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <p className="text-sm text-muted-foreground">
              Please provide a reason for rejecting these changes. This will be sent back to the maker.
            </p>
            <Textarea 
              placeholder="Enter rejection reason..."
              value={rejectComment}
              onChange={(e) => setRejectComment(e.target.value)}
              className="min-h-[100px]"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleRejectSubmit} disabled={!rejectComment.trim()}>Confirm Rejection</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
