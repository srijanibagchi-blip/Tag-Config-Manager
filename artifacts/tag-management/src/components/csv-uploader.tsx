import React, { useState, useRef } from "react";
import Papa from "papaparse";
import { UploadCloud, FileSpreadsheet, AlertCircle, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useTagsManager } from "@/hooks/use-tags-manager";
import type { BulkUploadRow, BulkUploadResponse } from "@workspace/api-client-react";

interface CSVUploaderProps {
  tagId: number;
  onSuccess: () => void;
}

export function CSVUploader({ tagId, onSuccess }: CSVUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<BulkUploadResponse | null>(null);
  const { bulkUpload } = useTagsManager();

  const handleDownloadSample = () => {
    const csvContent = "userId,region\n12345,North\n67890,South\nUSR-001,All Regions";
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "sample_users.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setResult(null);
    }
  };

  const handleUpload = () => {
    if (!file) return;

    setUploading(true);
    setProgress(10);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setProgress(40);
        
        // Transform and filter valid looking rows
        const rows: BulkUploadRow[] = results.data
          .map((row: any) => ({
            userId: row.user_id || row.userId || "",
            region: row.region || ""
          }))
          .filter(row => row.userId); // Basic client side filter

        setProgress(60);

        // Send to backend for actual validation and processing
        bulkUpload.mutate(
          { tagId, data: { rows } },
          {
            onSuccess: (res) => {
              setProgress(100);
              setResult(res);
              setUploading(false);
              if (res.failedRecords === 0 && res.validRecords > 0) {
                // Completely successful
                setTimeout(onSuccess, 2000);
              }
            },
            onError: () => {
              setUploading(false);
              setProgress(0);
            }
          }
        );
      },
      error: () => {
        setUploading(false);
        setProgress(0);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-foreground">Upload CSV/Excel</h3>
        <Button variant="link" size="sm" onClick={handleDownloadSample} className="text-primary h-auto p-0">
          <FileSpreadsheet className="w-4 h-4 mr-2" />
          Download Sample
        </Button>
      </div>

      {!result ? (
        <div className="border-2 border-dashed border-border rounded-xl p-8 text-center hover:bg-secondary/50 transition-colors">
          <input
            type="file"
            accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileChange}
          />
          
          <div className="flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary">
              <UploadCloud className="w-6 h-6" />
            </div>
            
            {file ? (
              <div className="text-sm">
                <p className="font-medium text-foreground">{file.name}</p>
                <p className="text-muted-foreground mt-1">{(file.size / 1024).toFixed(2)} KB</p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-medium text-foreground mb-1">Drag and drop file here</p>
                <p className="text-xs text-muted-foreground">or click to browse from your computer</p>
              </div>
            )}

            <div className="mt-2">
              <Button 
                variant={file ? "default" : "outline"} 
                onClick={() => file ? handleUpload() : fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? "Processing..." : file ? "Upload & Validate" : "Select File"}
              </Button>
            </div>
          </div>

          {uploading && (
            <div className="mt-6 space-y-2 max-w-sm mx-auto">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Uploading and validating...</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-card border rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-foreground">{result.totalRecords}</p>
              <p className="text-xs text-muted-foreground uppercase mt-1">Total</p>
            </div>
            <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-emerald-600">{result.validRecords}</p>
              <p className="text-xs text-emerald-600/80 uppercase mt-1">Valid</p>
            </div>
            <div className="bg-red-50 border border-red-100 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-red-600">{result.failedRecords}</p>
              <p className="text-xs text-red-600/80 uppercase mt-1">Failed</p>
            </div>
          </div>

          {result.failedRecords > 0 ? (
            <div className="mt-6">
              <Alert variant="destructive" className="bg-red-50 border-red-200">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertTitle className="text-red-800">Upload contained errors</AlertTitle>
                <AlertDescription className="text-red-700/90">
                  Please fix the following issues in your file and try again.
                </AlertDescription>
              </Alert>

              <div className="mt-4 border rounded-lg overflow-hidden bg-card">
                <div className="max-h-60 overflow-y-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-muted sticky top-0">
                      <tr>
                        <th className="px-4 py-2 font-medium">Row</th>
                        <th className="px-4 py-2 font-medium">User ID</th>
                        <th className="px-4 py-2 font-medium">Error Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {result.errors.map((err, i) => (
                        <tr key={i} className="hover:bg-muted/50">
                          <td className="px-4 py-2">{err.row}</td>
                          <td className="px-4 py-2">{err.userId || '-'}</td>
                          <td className="px-4 py-2 text-red-600">{err.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              
              <div className="mt-4 flex justify-end gap-3">
                <Button variant="outline" onClick={() => { setResult(null); setFile(null); }}>
                  Upload New File
                </Button>
                {result.validRecords > 0 && (
                  <Button onClick={onSuccess}>
                    Proceed with {result.validRecords} Valid Records
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-8 bg-emerald-50 rounded-xl border border-emerald-200">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mb-3" />
              <h3 className="text-lg font-semibold text-emerald-800">Validation Successful</h3>
              <p className="text-emerald-600/80 text-center max-w-sm mt-1 mb-6">
                All {result.validRecords} records are valid and ready to be processed.
              </p>
              <Button onClick={onSuccess} className="bg-emerald-600 hover:bg-emerald-700">
                Confirm & Add Users
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
