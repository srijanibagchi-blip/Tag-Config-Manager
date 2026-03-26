import React, { useState } from "react";
import { Layout } from "@/components/layout";
import { TagDrawer } from "@/components/tag-drawer";
import { ManageUsersModal } from "@/components/manage-users-modal";
import { StatusBadge } from "@/components/status-badge";
import { useListTags } from "@workspace/api-client-react";
import { useTagsManager } from "@/hooks/use-tags-manager";
import { 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  Edit2, 
  Users, 
  Trash2,
  ChevronDown,
  ChevronRight,
  MoreHorizontal
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import type { Tag } from "@workspace/api-client-react";

export default function TagsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedTag, setSelectedTag] = useState<Tag | null>(null);
  const [manageUsersTag, setManageUsersTag] = useState<{id: number, name: string} | null>(null);
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});

  const { data, isLoading } = useListTags({ search, status: statusFilter });
  const { deleteTag } = useTagsManager();

  const handleCreate = () => {
    setSelectedTag(null);
    setDrawerOpen(true);
  };

  const handleEdit = (tag: Tag) => {
    setSelectedTag(tag);
    setDrawerOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this tag? This action cannot be undone.")) {
      deleteTag.mutate({ tagId: id });
    }
  };

  const toggleRow = (id: number) => {
    setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <Layout>
      <div className="flex flex-col gap-6 animate-in fade-in duration-500">
        
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground tracking-tight">Tag Management</h1>
            <p className="text-sm text-muted-foreground mt-1">Create and manage operational tags and their configurations.</p>
          </div>
          <Button 
            onClick={handleCreate} 
            className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Tag
          </Button>
        </div>

        {/* Filters Section */}
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search by tag name or identifier..." 
              className="pl-9 bg-secondary/50 focus-visible:bg-background transition-colors"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <select 
                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:ring-1 focus-visible:ring-primary"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="PENDING_APPROVAL">Pending Approval</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground">
                <tr>
                  <th className="w-10 px-4 py-3"></th>
                  <th className="px-4 py-3 font-semibold uppercase text-xs tracking-wider">Tag Details</th>
                  <th className="px-4 py-3 font-semibold uppercase text-xs tracking-wider">Regions</th>
                  <th className="px-4 py-3 font-semibold uppercase text-xs tracking-wider text-center">Users</th>
                  <th className="px-4 py-3 font-semibold uppercase text-xs tracking-wider">Status</th>
                  <th className="px-4 py-3 font-semibold uppercase text-xs tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center">
                        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-4"></div>
                        Loading tags data...
                      </div>
                    </td>
                  </tr>
                ) : !data?.tags || data.tags.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                      No tags found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  data.tags.map((tag) => (
                    <React.Fragment key={tag.id}>
                      <tr className="hover:bg-muted/30 transition-colors group">
                        <td className="px-4 py-3 text-center">
                          <button 
                            onClick={() => toggleRow(tag.id)}
                            className="p-1 rounded-md hover:bg-secondary text-muted-foreground transition-colors"
                          >
                            {expandedRows[tag.id] ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-foreground">{tag.tagName}</div>
                          <div className="text-xs font-mono text-muted-foreground mt-0.5 bg-secondary inline-block px-1.5 py-0.5 rounded">
                            {tag.tagIdentifier}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {tag.regionConfigs.slice(0, 2).map((rc, idx) => (
                              <span key={idx} className="text-xs border border-border bg-secondary px-2 py-0.5 rounded-full">
                                {rc.region}
                              </span>
                            ))}
                            {tag.regionConfigs.length > 2 && (
                              <span className="text-xs border border-border bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                                +{tag.regionConfigs.length - 2}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="inline-flex items-center justify-center bg-primary/10 text-primary font-semibold px-2.5 py-1 rounded-full text-xs min-w-[2rem]">
                            {tag.usersCount}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={tag.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem onClick={() => handleEdit(tag)}>
                                <Edit2 className="mr-2 h-4 w-4 text-muted-foreground" />
                                <span>Edit Details</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setManageUsersTag({ id: tag.id, name: tag.tagName })}>
                                <Users className="mr-2 h-4 w-4 text-primary" />
                                <span className="font-medium text-primary">Manage Users</span>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleDelete(tag.id)} className="text-destructive focus:bg-destructive/10">
                                <Trash2 className="mr-2 h-4 w-4" />
                                <span>Delete Tag</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                      {expandedRows[tag.id] && (
                        <tr className="bg-secondary/30 border-b border-border">
                          <td colSpan={6} className="px-12 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {tag.regionConfigs.map((rc, idx) => (
                                <div key={idx} className="bg-card border border-border rounded-lg p-3 shadow-sm flex items-center justify-between">
                                  <div>
                                    <span className="text-xs font-semibold uppercase text-muted-foreground">{rc.region}</span>
                                    <div className="flex items-center gap-3 mt-1.5">
                                      <span className="text-sm font-medium flex items-center gap-1.5">
                                        <div className={`w-2 h-2 rounded-full ${rc.taskVisibility ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
                                        Visible
                                      </span>
                                      <span className="text-xs text-muted-foreground border-l border-border pl-3">
                                        Cap: <strong className="text-foreground">{rc.taskCapping}</strong>
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                            {tag.description && (
                              <div className="mt-4 text-sm text-muted-foreground bg-card p-3 rounded-lg border border-border">
                                <strong className="text-foreground block mb-1">Description:</strong>
                                {tag.description}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination mockup */}
          <div className="p-4 border-t border-border flex items-center justify-between text-sm text-muted-foreground bg-muted/20">
            <span>Showing 1 to {data?.tags?.length || 0} of {data?.total || 0} results</span>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" disabled>Previous</Button>
              <Button variant="outline" size="sm" disabled>Next</Button>
            </div>
          </div>
        </div>
      </div>

      <TagDrawer 
        isOpen={drawerOpen} 
        onClose={() => setDrawerOpen(false)} 
        tag={selectedTag} 
      />

      <ManageUsersModal
        tagId={manageUsersTag?.id || null}
        tagName={manageUsersTag?.name || ""}
        onClose={() => setManageUsersTag(null)}
      />
    </Layout>
  );
}
