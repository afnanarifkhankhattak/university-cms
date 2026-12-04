import { useCallback, useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { FormField } from '../../components/ui/FormField';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { useToast } from '../../components/ui/ToastProvider';
import { hostelService } from '../../services/hostelService';

export function StudentHostelPage() {
  const { notify } = useToast();
  const [hostels, setHostels] = useState([]);
  const [apps, setApps] = useState([]);
  const [allocInfo, setAllocInfo] = useState({ active: null, history: [] });
  const [complaints, setComplaints] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [requestMode, setRequestMode] = useState('complaint');
  const [appForm, setAppForm] = useState({
    preferredHostelId: '',
    preferredRoomType: 'DOUBLE',
    reason: '',
  });
  const [complaintForm, setComplaintForm] = useState({
    subject: '',
    category: 'ELECTRICAL',
    priority: 'MEDIUM',
    description: '',
  });
  const [transferForm, setTransferForm] = useState({ reason: '' });
  const [prefForm, setPrefForm] = useState({
    sleepSchedule: 'MODERATE',
    studyHabit: 'FLEXIBLE',
    cleanlinessLevel: 'MODERATE',
    noiseTolerance: 'MEDIUM',
    guestPreference: 'OCCASIONAL',
    smokingStatus: 'NON_SMOKER',
    isSeekingRoommate: true,
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [hList, myApps, myAlloc, myCmp] = await Promise.all([
        hostelService.getHostels(),
        hostelService.getMyApplications(),
        hostelService.getMyAllocations(),
        hostelService.getMyComplaints(),
      ]);
      setHostels(hList);
      setApps(myApps);
      setAllocInfo(myAlloc);
      setComplaints(myCmp);

      if (hList.length) {
        setAppForm((prev) => ({
          ...prev,
          preferredHostelId: prev.preferredHostelId || hList[0]._id,
        }));
      }

      const prefRes = await hostelService.getRoommatePreferences();
      if (prefRes?.preference) {
        setPrefForm({
          sleepSchedule: prefRes.preference.sleepSchedule,
          studyHabit: prefRes.preference.studyHabit,
          cleanlinessLevel: prefRes.preference.cleanlinessLevel,
          noiseTolerance: prefRes.preference.noiseTolerance,
          guestPreference: prefRes.preference.guestPreference,
          smokingStatus: prefRes.preference.smokingStatus,
          isSeekingRoommate: prefRes.preference.isSeekingRoommate,
        });
        const recRes = await hostelService.getRoommateRecommendations();
        setRecommendations(recRes?.recommendations || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load hostel portal.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      await hostelService.submitApplication(appForm);
      setAppForm((prev) => ({ ...prev, reason: '' }));
      notify('Hostel application submitted.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Application failed.', 'error');
    }
  };

  const handleComplaint = async (e) => {
    e.preventDefault();
    try {
      await hostelService.submitComplaint({
        ...complaintForm,
        hostelId: allocInfo.active?.hostelId?._id || hostels[0]?._id,
        roomId: allocInfo.active?.roomId?._id || null,
      });
      setComplaintForm({
        subject: '',
        category: 'ELECTRICAL',
        priority: 'MEDIUM',
        description: '',
      });
      notify('Complaint submitted to hostel office.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Complaint submission failed.', 'error');
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    try {
      await hostelService.submitTransferRequest(transferForm);
      setTransferForm({ reason: '' });
      notify('Room transfer request submitted.', 'success');
    } catch (err) {
      notify(err.response?.data?.message || 'Transfer request failed.', 'error');
    }
  };

  const handleSavePrefsAndMatch = async (e) => {
    e.preventDefault();
    try {
      await hostelService.saveRoommatePreferences(prefForm);
      const recRes = await hostelService.getRoommateRecommendations();
      setRecommendations(recRes?.recommendations || []);
      notify('Preferences saved & compatibility matches updated.', 'success');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save preferences.', 'error');
    }
  };

  const handleVote = async (candidateStudentId) => {
    try {
      await hostelService.voteRoommate({ candidateStudentId });
      notify('Roommate preference vote recorded.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Unable to cast vote.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your hostel details..." />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hostel Accommodation & Roommate Matching"
        subtitle="Apply for a hostel room, log maintenance complaints or transfer requests, and match roommates."
        breadcrumbs={['Student Portal', 'Hostel & Roommates']}
      />

      <Card title="Current Room Allocation">
        {allocInfo.active ? (
          <p className="text-sm text-slate-700">
            Hostel: <strong>{allocInfo.active.hostelId?.name}</strong> • Room:{' '}
            <strong>{allocInfo.active.roomId?.roomNumber}</strong> • Bed #
            <strong>{allocInfo.active.bedNumber}</strong>
          </p>
        ) : (
          <p className="text-sm text-slate-500">No active room allocation yet.</p>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Apply for Hostel Accommodation">
          <form onSubmit={handleApply} className="space-y-3">
            <FormField id="pref-hostel" label="Preferred Hostel" required>
              <select
                id="pref-hostel"
                value={appForm.preferredHostelId}
                onChange={(e) => setAppForm({ ...appForm, preferredHostelId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {hostels.map((h) => (
                  <option key={h._id} value={h._id}>
                    {h.name} ({h.genderType})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="pref-room-type" label="Preferred Room Type" required>
              <select
                id="pref-room-type"
                value={appForm.preferredRoomType}
                onChange={(e) => setAppForm({ ...appForm, preferredRoomType: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="SINGLE">Single</option>
                <option value="DOUBLE">Double</option>
                <option value="TRIPLE">Triple</option>
                <option value="QUAD">Quad</option>
              </select>
            </FormField>

            <FormField id="app-reason" label="Reason for Application" required>
              <textarea
                id="app-reason"
                rows={2}
                required
                placeholder="Reason for requesting hostel accommodation..."
                value={appForm.reason}
                onChange={(e) => setAppForm({ ...appForm, reason: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </FormField>

            <Button type="submit">Submit Application</Button>
          </form>
        </Card>

        <Card title="Hostel Complaint or Room Transfer Request">
          <div className="mb-3 flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={requestMode === 'complaint' ? 'primary' : 'secondary'}
              onClick={() => setRequestMode('complaint')}
            >
              Submit Complaint
            </Button>
            <Button
              type="button"
              size="sm"
              variant={requestMode === 'transfer' ? 'primary' : 'secondary'}
              onClick={() => setRequestMode('transfer')}
            >
              Room Transfer
            </Button>
          </div>

          {requestMode === 'complaint' ? (
            <form onSubmit={handleComplaint} className="space-y-3">
              <FormField id="cmp-subject" label="Complaint Subject" required>
                <input
                  id="cmp-subject"
                  type="text"
                  required
                  placeholder="e.g., Fan not working in room"
                  value={complaintForm.subject}
                  onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </FormField>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField id="cmp-category" label="Category" required>
                  <select
                    id="cmp-category"
                    value={complaintForm.category}
                    onChange={(e) => setComplaintForm({ ...complaintForm, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="ELECTRICAL">Electrical</option>
                    <option value="PLUMBING">Plumbing</option>
                    <option value="FURNITURE">Furniture</option>
                    <option value="CLEANLINESS">Cleanliness</option>
                    <option value="INTERNET">Internet</option>
                    <option value="OTHER">Other</option>
                  </select>
                </FormField>

                <FormField id="cmp-priority" label="Priority" required>
                  <select
                    id="cmp-priority"
                    value={complaintForm.priority}
                    onChange={(e) => setComplaintForm({ ...complaintForm, priority: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </FormField>
              </div>

              <FormField id="cmp-desc" label="Issue Description" required>
                <textarea
                  id="cmp-desc"
                  rows={2}
                  required
                  placeholder="Describe the issue..."
                  value={complaintForm.description}
                  onChange={(e) => setComplaintForm({ ...complaintForm, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </FormField>

              <Button type="submit">Submit Complaint</Button>
            </form>
          ) : allocInfo.active ? (
            <form onSubmit={handleTransfer} className="space-y-3">
              <FormField
                id="transfer-reason"
                label="Room Transfer Reason"
                required
                hint="Requires an active room allocation."
              >
                <textarea
                  id="transfer-reason"
                  rows={3}
                  required
                  placeholder="Explain why you are requesting a room transfer..."
                  value={transferForm.reason}
                  onChange={(e) => setTransferForm({ reason: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </FormField>
              <Button type="submit">Request Room Transfer</Button>
            </form>
          ) : (
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              You need an active room allocation before submitting a room transfer request.
            </p>
          )}
        </Card>
      </div>

      <Card title="My Hostel Applications & Complaints">
        <DataTable
          columns={[
            { key: 'preferredRoomType', label: 'Room Type' },
            { key: 'reason', label: 'Reason' },
            { key: 'status', label: 'Status', render: (a) => <StatusBadge status={a.status} /> },
          ]}
          rows={apps}
        />
        <div className="mt-4">
          <DataTable
            columns={[
              { key: 'subject', label: 'Complaint' },
              { key: 'category', label: 'Category' },
              { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} /> },
            ]}
            rows={complaints}
          />
        </div>
      </Card>

      <Card
        title="Roommate Preferences & Compatibility Matches"
        subtitle="Compatibility score (0–100 pts) based on sleep schedule, study habit, and cleanliness preferences."
      >
        <form onSubmit={handleSavePrefsAndMatch} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FormField id="pref-sleep" label="Sleep Schedule">
            <select
              id="pref-sleep"
              value={prefForm.sleepSchedule}
              onChange={(e) => setPrefForm({ ...prefForm, sleepSchedule: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="EARLY_BIRD">Early Bird</option>
              <option value="MODERATE">Moderate Sleep</option>
              <option value="NIGHT_OWL">Night Owl</option>
            </select>
          </FormField>

          <FormField id="pref-study" label="Study Habit">
            <select
              id="pref-study"
              value={prefForm.studyHabit}
              onChange={(e) => setPrefForm({ ...prefForm, studyHabit: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="QUIET_INDIVIDUAL">Quiet Individual</option>
              <option value="GROUP_STUDY">Group Study</option>
              <option value="FLEXIBLE">Flexible Study</option>
            </select>
          </FormField>

          <FormField id="pref-clean" label="Cleanliness Level">
            <select
              id="pref-clean"
              value={prefForm.cleanlinessLevel}
              onChange={(e) => setPrefForm({ ...prefForm, cleanlinessLevel: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="STRICT">Strict Cleanliness</option>
              <option value="MODERATE">Moderate Cleanliness</option>
              <option value="RELAXED">Relaxed Cleanliness</option>
            </select>
          </FormField>

          <div className="sm:col-span-3">
            <Button type="submit">Save Preferences &amp; Compute Matches</Button>
          </div>
        </form>

        <div className="mt-4">
          <DataTable
            columns={[
              { key: 'fullName', label: 'Candidate' },
              { key: 'registrationNumber', label: 'Reg #' },
              {
                key: 'compatibilityScore',
                label: 'Compatibility Score',
                render: (r) => <strong>{r.compatibilityScore} / 100</strong>,
              },
              {
                key: 'vote',
                label: 'Preference Vote',
                render: (r) => (
                  <Button
                    size="sm"
                    disabled={r.hasVoted}
                    onClick={() => handleVote(r.candidateStudentId)}
                  >
                    {r.hasVoted ? 'Voted' : 'Vote'}
                  </Button>
                ),
              },
            ]}
            rows={recommendations}
            keyField="candidateStudentId"
            emptyTitle="No roommate candidates yet"
            emptyDescription="Other seeking students with matching preferences will appear here."
          />
        </div>
      </Card>
    </div>
  );
}