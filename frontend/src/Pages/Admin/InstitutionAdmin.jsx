// src/Pages/Admin/InstitutionAdmin.jsx
import { useState, useEffect } from 'react';
import { institutionService } from '../../services/api';
import '../../styles/AdminShared.css';

const InstitutionAdmin = ({ activeInstitution, institutions: propInstitutions, onInstitutionsChange }) => {
    const [institutions, setInstitutions] = useState([]);
    const [loading, setLoading]           = useState(true);
    const [showForm, setShowForm]         = useState(false);
    const [editTarget, setEditTarget]     = useState(null);
    const [formName, setFormName]         = useState('');
    const [formError, setFormError]       = useState('');
    const [saving, setSaving]             = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [apiError, setApiError]         = useState('');

    const loadInstitutions = async () => {
        try {
            setLoading(true);
            const data = await institutionService.getAll();
            const list = data.institutions || [];
            setInstitutions(list);
            if (onInstitutionsChange) onInstitutionsChange(list);
        } catch (err) {
            console.error('Error cargando instituciones:', err);
            setApiError('Error al cargar instituciones');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadInstitutions();
    }, []);

    const openCreate = () => { setEditTarget(null); setFormName(''); setFormError(''); setApiError(''); setShowForm(true); };
    const openEdit   = (inst) => { setEditTarget(inst); setFormName(inst.name); setFormError(''); setApiError(''); setShowForm(true); };

    const handleSave = async () => {
        if (!formName.trim()) { setFormError('El nombre es obligatorio'); return; }
        setSaving(true);
        try {
            if (!editTarget) {
                await institutionService.create(formName.trim());
            } else {
                await institutionService.update(editTarget.id, formName.trim());
            }
            setShowForm(false);
            await loadInstitutions();
        } catch (err) {
            setFormError(err?.response?.data?.error || 'Error al guardar');
        } finally {
            setSaving(false);
        }
    };

    const handleToggle = async (inst) => {
        try {
            await institutionService.toggle(inst.id);
            await loadInstitutions();
        } catch (err) {
            setApiError(err?.response?.data?.error || 'Error al cambiar estado');
        }
    };

    const handleDelete = async (inst) => {
        try {
            await institutionService.delete(inst.id);
            setDeleteConfirm(null);
            await loadInstitutions();
        } catch (err) {
            setDeleteConfirm(null);
            setApiError(err?.response?.data?.error || 'Error al eliminar institución');
        }
    };

    const display = activeInstitution
        ? institutions.filter(i => i.id === activeInstitution.id)
        : institutions;

    return (
        <div className="admin-view">
            <div className="view-header">
                <div>
                    <h2 className="view-title">🏛️ Instituciones</h2>
                    <p className="view-subtitle">Centros educativos del sistema</p>
                </div>
                <button className="btn-admin-primary" onClick={openCreate}>+ Nueva</button>
            </div>

            {apiError && (
                <div className="api-error-banner" onClick={() => setApiError('')}>
                    ⚠️ {apiError}
                </div>
            )}

            {/* Stats */}
            <div className="stats-row">
                <div className="stat-card">
                    <span className="stat-num">{institutions.length}</span>
                    <span className="stat-label">Total</span>
                </div>
                <div className="stat-card">
                    <span className="stat-num">{institutions.filter(i => i.active).length}</span>
                    <span className="stat-label">Activas</span>
                </div>
                <div className="stat-card">
                    <span className="stat-num">{institutions.reduce((s, i) => s + (i.employeeCount || 0), 0)}</span>
                    <span className="stat-label">Empleados</span>
                </div>
            </div>

            {/* Table */}
            <div className="admin-table-wrap">
                {loading ? (
                    <div className="table-empty">Cargando...</div>
                ) : (
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Centro</th>
                                <th>Empleados</th>
                                <th>Alta</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {display.map(inst => (
                                <tr key={inst.id}>
                                    <td><span className="table-icon">🏫</span><strong>{inst.name}</strong></td>
                                    <td><span className="employee-count">{inst.employeeCount ?? 0}</span></td>
                                    <td className="text-muted">{inst.createdAt || '—'}</td>
                                    <td>
                                        <span className={`table-badge ${inst.active ? 'badge-active' : 'badge-inactive'}`}>
                                            {inst.active ? '✅ Activo' : '⏸️ Inactivo'}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="table-actions">
                                            <button className="btn-table-edit"   onClick={() => openEdit(inst)}>Editar</button>
                                            <button className="btn-table-toggle" onClick={() => handleToggle(inst)}>
                                                {inst.active ? 'Pausar' : 'Activar'}
                                            </button>
                                            <button className="btn-table-delete" onClick={() => { setApiError(''); setDeleteConfirm(inst); }}>Eliminar</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                {!loading && display.length === 0 && <div className="table-empty">No hay instituciones.</div>}
            </div>

            {/* Form Modal */}
            {showForm && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="admin-modal admin-modal-sm" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-title">{editTarget ? 'Editar institución' : 'Nueva institución'}</h3>
                        <div className="form-group">
                            <label className="form-lbl">Nombre del centro</label>
                            <input
                                className={`admin-input ${formError ? 'input-error' : ''}`}
                                placeholder="Ej: IES Gran Vía"
                                value={formName}
                                onChange={e => { setFormName(e.target.value); setFormError(''); }}
                                autoFocus
                            />
                            {formError && <span className="input-error-msg">{formError}</span>}
                        </div>
                        <div className="modal-footer-btns">
                            <button className="btn-modal-cancel" onClick={() => setShowForm(false)} disabled={saving}>Cancelar</button>
                            <button className="btn-modal-save"   onClick={handleSave} disabled={saving}>
                                {saving ? 'Guardando...' : (editTarget ? 'Guardar' : 'Crear')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirm */}
            {deleteConfirm && (
                <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
                    <div className="admin-modal admin-modal-sm" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-title">¿Eliminar institución?</h3>
                        <p className="modal-hint">Se eliminará <strong>{deleteConfirm.name}</strong> del sistema. Esta acción no puede deshacerse.</p>
                        <div className="modal-footer-btns">
                            <button className="btn-modal-cancel" onClick={() => setDeleteConfirm(null)}>Cancelar</button>
                            <button className="btn-modal-delete" onClick={() => handleDelete(deleteConfirm)}>Eliminar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default InstitutionAdmin;
