import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/admin/AdminLayout';
import ProtectedRoute from '../../components/admin/ProtectedRoute';
import { FolderOpen, File, Trash2, Eye, EyeOff, Search } from 'lucide-react';

interface FileItem {
  id: string;
  filename: string;
  storage_path: string;
  file_type: string;
  file_size: number;
  title: string;
  description: string;
  tags: string[];
  is_active: boolean;
  created_at: string;
  category_id: string;
}

interface Category {
  id: string;
  name: string;
  description: string;
}

export default function FilesPage() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [filesResult, categoriesResult] = await Promise.all([
        supabase.from('files').select('*').order('created_at', { ascending: false }),
        supabase.from('file_categories').select('*').order('name')
      ]);

      if (filesResult.error) throw filesResult.error;
      if (categoriesResult.error) throw categoriesResult.error;

      setFiles(filesResult.data || []);
      setCategories(categoriesResult.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleActive = async (file: FileItem) => {
    try {
      const { error } = await supabase
        .from('files')
        .update({ is_active: !file.is_active })
        .eq('id', file.id);

      if (error) throw error;

      setFiles(files.map(f =>
        f.id === file.id ? { ...f, is_active: !f.is_active } : f
      ));
      if (selectedFile?.id === file.id) {
        setSelectedFile({ ...selectedFile, is_active: !selectedFile.is_active });
      }
    } catch (error) {
      console.error('Error toggling active status:', error);
      alert('Failed to update file status');
    }
  };

  const deleteFile = async (id: string) => {
    if (!confirm('Are you sure you want to delete this file?')) return;

    try {
      const { error } = await supabase
        .from('files')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setFiles(files.filter(f => f.id !== id));
      if (selectedFile?.id === id) setSelectedFile(null);
    } catch (error) {
      console.error('Error deleting file:', error);
      alert('Failed to delete file');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getCategoryName = (categoryId: string) => {
    return categories.find(c => c.id === categoryId)?.name || 'Uncategorized';
  };

  const filteredFiles = files.filter(file => {
    const matchesCategory = selectedCategory === 'all' || file.category_id === selectedCategory;
    const matchesSearch = searchTerm === '' ||
      file.filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
      file.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      file.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <ProtectedRoute>
      <AdminLayout currentPage="files">
        <div className="mb-6">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                All ({files.length})
              </button>
              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors capitalize ${
                    selectedCategory === category.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {category.name} ({files.filter(f => f.category_id === category.id).length})
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-64">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search files..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Files ({filteredFiles.length})</h3>
              </div>
              <div className="divide-y divide-gray-200 max-h-[calc(100vh-340px)] overflow-y-auto">
                {loading ? (
                  <div className="p-8 text-center text-gray-500">Loading...</div>
                ) : filteredFiles.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">No files found</div>
                ) : (
                  filteredFiles.map((file) => (
                    <button
                      key={file.id}
                      onClick={() => setSelectedFile(file)}
                      className={`w-full text-left p-4 hover:bg-gray-50 transition-colors ${
                        selectedFile?.id === file.id ? 'bg-blue-50' : ''
                      } ${!file.is_active ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-start gap-3">
                        <File className="w-5 h-5 text-gray-400 mt-1" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">{file.title}</p>
                          <p className="text-sm text-gray-600 truncate">{file.filename}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-gray-500">{formatFileSize(file.file_size)}</span>
                            <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded capitalize">
                              {getCategoryName(file.category_id)}
                            </span>
                            {!file.is_active && (
                              <span className="text-xs px-2 py-0.5 bg-red-100 text-red-600 rounded">
                                Hidden
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            {selectedFile ? (
              <div className="bg-white rounded-lg shadow">
                <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-gray-900">File Details</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleActive(selectedFile)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                        selectedFile.is_active
                          ? 'bg-green-100 text-green-700 hover:bg-green-200'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {selectedFile.is_active ? (
                        <>
                          <Eye className="w-4 h-4" />
                          Visible
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-4 h-4" />
                          Hidden
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => deleteFile(selectedFile.id)}
                      className="text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                      <p className="text-gray-900">{selectedFile.title}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                      <p className="text-gray-900 capitalize">{getCategoryName(selectedFile.category_id)}</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Filename</label>
                    <p className="text-gray-900 font-mono text-sm bg-gray-50 p-2 rounded">{selectedFile.filename}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Storage Path</label>
                    <p className="text-gray-900 font-mono text-sm bg-gray-50 p-2 rounded break-all">{selectedFile.storage_path}</p>
                  </div>

                  {selectedFile.description && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <p className="text-gray-900 whitespace-pre-wrap">{selectedFile.description}</p>
                      </div>
                    </div>
                  )}

                  {selectedFile.tags && selectedFile.tags.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tags</label>
                      <div className="flex flex-wrap gap-2">
                        {selectedFile.tags.map((tag, index) => (
                          <span
                            key={index}
                            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">File Type</label>
                      <p className="text-gray-900">{selectedFile.file_type}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">File Size</label>
                      <p className="text-gray-900">{formatFileSize(selectedFile.file_size)}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                      <p className={`font-medium ${selectedFile.is_active ? 'text-green-600' : 'text-red-600'}`}>
                        {selectedFile.is_active ? 'Active' : 'Inactive'}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Uploaded</label>
                    <p className="text-gray-600">{new Date(selectedFile.created_at).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <FolderOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">Select a file to view details</p>
                <p className="text-sm text-gray-400 mt-2">
                  File uploads can be managed through Supabase Storage
                </p>
              </div>
            )}
          </div>
        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}
