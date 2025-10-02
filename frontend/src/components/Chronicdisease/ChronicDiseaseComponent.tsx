import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Save, X } from 'lucide-react';
import { 
  GetAllChronicDiseases, 
  CreateChronicDisease, 
  UpdateChronicDiseaseById, 
  DeleteChronicDiseaseById 
} from '../../services/chronicdiseases';

// Types
interface ChronicDisease {
  ID: number;
  name: string;
  CreatedAt?: string;
  UpdatedAt?: string;
}

const ChronicDiseaseComponent: React.FC = () => {
  const [diseases, setDiseases] = useState<ChronicDisease[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [newDiseaseName, setNewDiseaseName] = useState<string>('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Fetch all chronic diseases
  const fetchDiseases = async () => {
    try {
      setLoading(true);
      const res = await GetAllChronicDiseases();

      if (res.data) {
        setDiseases(res.data);
      }
    } catch (err) {
      setError('Failed to fetch chronic diseases');
    } finally {
      setLoading(false);
    }
  };

  // Create new chronic disease
  const createDisease = async () => {
    if (!newDiseaseName.trim()) return;

    try {
      const res = await CreateChronicDisease({ name: newDiseaseName.trim() });
      if (res.data) {
        setDiseases([...diseases, res.data]);
      }
      setNewDiseaseName('');
      setShowAddForm(false);
      fetchDiseases();
    } catch (err) {
      setError('Failed to create chronic disease');
    }
  };

  // Update chronic disease
  const updateDisease = async (id: number) => {
  if (!editName.trim()) return;

  try {
    const res = await UpdateChronicDiseaseById(id, { name: editName.trim() });
    if (res.data) {
      setDiseases(diseases.map(d => 
        d.ID === id ? { ...d, ...res.data, ID: id } : d
      ));
    }
    setEditingId(null);
    setEditName('');
    fetchDiseases();
  } catch (err) {
    setError('Failed to update chronic disease');
  }
};

  // Delete chronic disease
  const deleteDisease = async (id: number) => {
    if (!confirm('Are you sure you want to delete this chronic disease?')) return;

    try {
      await DeleteChronicDiseaseById(id);
      setDiseases(diseases.filter(d => d.ID !== id));
      fetchDiseases();
    } catch (err) {
      setError('Failed to delete chronic disease');
    }
  };

  // Start editing
  const startEdit = (disease: ChronicDisease) => {
    setEditingId(disease.ID);
    setEditName(disease.name);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
  };

  useEffect(() => {
    fetchDiseases();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg">
        {/* Header */}
        <div className="border-b border-gray-200 p-6">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900">Chronic Diseases</h1>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2 transition-colors"
            >
              <Plus size={20} />
              Add Disease
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg m-6">
            {error}
          </div>
        )}

        {/* Add Form */}
        {showAddForm && (
          <div className="border-b border-gray-200 p-6">
            <div className="flex gap-2">
              <input
                type="text"
                value={newDiseaseName}
                onChange={(e) => setNewDiseaseName(e.target.value)}
                placeholder="Enter chronic disease name..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                onKeyDown={(e) => e.key === 'Enter' && createDisease()}
              />
              <button
                onClick={createDisease}
                disabled={!newDiseaseName.trim()}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Save size={16} />
                Save
              </button>
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setNewDiseaseName('');
                }}
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 flex items-center gap-2"
              >
                <X size={16} />
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Disease List */}
        <div className="p-6">
          {diseases.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p className="text-lg">No chronic diseases found</p>
              <p className="text-sm">Add a new chronic disease to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {diseases.map((disease) => (
                <div
                  key={disease.ID}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1">
                    {editingId === disease.ID ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        onKeyDown={(e) => e.key === 'Enter' && updateDisease(disease.ID)}
                      />
                    ) : (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{disease.name}</h3>
                        <p className="text-sm text-gray-500">ID: {disease.ID}</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex gap-2 ml-4">
                    {editingId === disease.ID ? (
                      <>
                        <button
                          onClick={() => updateDisease(disease.ID)}
                          disabled={!editName.trim()}
                          className="bg-green-600 text-white p-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Save size={16} />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="bg-gray-600 text-white p-2 rounded-lg hover:bg-gray-700"
                        >
                          <X size={16} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => startEdit(disease)}
                          className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => deleteDisease(disease.ID)}
                          className="bg-red-600 text-white p-2 rounded-lg hover:bg-red-700"
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 px-6 py-4">
          <p className="text-sm text-gray-500">
            Total: {diseases.length} chronic disease{diseases.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ChronicDiseaseComponent;
