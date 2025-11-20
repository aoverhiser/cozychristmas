import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  Gift, 
  Plus, 
  Trash2, 
  Snowflake, 
  Coffee,
  PartyPopper,
  Utensils,
  Loader2
} from 'lucide-react';

// Firebase Imports
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithCustomToken, 
  signInAnonymously, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc,
  onSnapshot, 
  serverTimestamp 
} from 'firebase/firestore';

// --- Firebase Configuration ---
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCcG23B0ZmsmByn9sZscN0vr9e2AhbgLHo",
  authDomain: "cozy-christmas-2025.firebaseapp.com",
  projectId: "cozy-christmas-2025",
  storageBucket: "cozy-christmas-2025.firebasestorage.app",
  messagingSenderId: "117193584744",
  appId: "1:117193584744:web:404cf389f29bae2c344bdd",
  measurementId: "G-N09PG7WPJJ"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// You can name this whatever you want, it creates a "folder" in your database
const appId = 'christmas-plans-2025';

// --- Constants ---
const DATES = [
  { id: '2025-12-22', label: 'Mon, Dec 22', short: 'Dec 22' },
  { id: '2025-12-23', label: 'Tue, Dec 23', short: 'Dec 23' },
  { id: '2025-12-24', label: 'Wed, Dec 24', short: 'Dec 24' },
  { id: '2025-12-25', label: 'Thu, Dec 25', short: 'Dec 25' },
  { id: '2025-12-26', label: 'Fri, Dec 26', short: 'Dec 26' },
];

const ACTIVITY_TYPES = [
  { id: 'food', icon: Utensils, label: 'Meal', color: 'bg-orange-100 text-orange-700 border-orange-200' },
  { id: 'fun', icon: PartyPopper, label: 'Fun/Party', color: 'bg-purple-100 text-purple-700 border-purple-200' },
  { id: 'relax', icon: Coffee, label: 'Relax', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  { id: 'tradition', icon: Gift, label: 'Tradition', color: 'bg-red-100 text-red-700 border-red-200' },
];

// --- Main Component ---
export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        // We still connect in the background so we can save data securely,
        // but the user doesn't have to do anything.
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth error:", error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (authLoading) {
    return (
      <div className="flex h-screen flex-col gap-4 items-center justify-center bg-red-50">
        <Loader2 className="h-10 w-10 animate-spin text-red-600" />
        <p className="text-red-800 font-medium animate-pulse">Loading Holiday Schedule...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-12">
      {/* Festive Header */}
      <header className="bg-red-700 text-white shadow-lg sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-full backdrop-blur-sm">
              <Snowflake className="h-6 w-6 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="font-bold text-xl sm:text-2xl leading-tight flex items-center gap-2">
                Holiday Planner
                <span className="hidden sm:inline text-red-200 font-normal text-base">| 2025</span>
              </h1>
              <p className="text-xs text-red-100 opacity-90">Collaborative Family Agenda</p>
            </div>
          </div>
          
          {/* Removed the User ID badge for a seamless, "no login" feel */}
        </div>
      </header>

      {/* Main Calendar Area */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <PlannerBoard user={user} appId={appId} db={db} />
      </main>
    </div>
  );
}

// --- Planner Board Component ---
function PlannerBoard({ user, appId, db }) {
  const [events, setEvents] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(DATES[0].id);
  const [editingEvent, setEditingEvent] = useState(null);

  // Fetch Events
  useEffect(() => {
    if (!user) return;
    const q = collection(db, 'artifacts', appId, 'public', 'data', 'calendar_events');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setEvents(fetched);
    }, (err) => console.error("Fetch error:", err));
    return () => unsubscribe();
  }, [user, appId, db]);

  // Delete Event
  const handleDelete = async (id) => {
    if (!confirm("Remove this activity?")) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'calendar_events', id));
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  // Open Modal for New Event
  const openAddModal = (dateId) => {
    setEditingEvent(null);
    setSelectedDate(dateId);
    setIsModalOpen(true);
  };

  // Open Modal for Editing
  const openEditModal = (event) => {
    setEditingEvent(event);
    setIsModalOpen(true);
  };

  return (
    <>
      {/* Mobile: Stacked, Desktop: Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
        {DATES.map((date) => {
          // Filter and sort events for this column
          const dayEvents = events
            .filter(e => e.date === date.id)
            .sort((a, b) => a.time.localeCompare(b.time));

          return (
            <div key={date.id} className="flex flex-col h-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              {/* Date Header */}
              <div className="bg-emerald-800 p-3 text-center border-b border-emerald-900 sticky top-0 z-10">
                <h3 className="font-bold text-white text-lg">{date.short}</h3>
                <span className="text-xs text-emerald-200 uppercase tracking-widest font-medium">
                  {new Date(date.id + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' })}
                </span>
              </div>

              {/* Events List */}
              <div className="flex-1 p-3 space-y-3 min-h-[200px] bg-slate-50/50">
                {dayEvents.length === 0 ? (
                  <div className="text-center py-8 opacity-40">
                    <Snowflake className="h-8 w-8 mx-auto text-slate-400 mb-2" />
                    <p className="text-xs text-slate-500">No plans yet</p>
                  </div>
                ) : (
                  dayEvents.map((event) => (
                    <EventCard 
                      key={event.id} 
                      event={event} 
                      onDelete={() => handleDelete(event.id)}
                      onEdit={() => openEditModal(event)}
                    />
                  ))
                )}
              </div>

              {/* Add Button Footer */}
              <div className="p-3 border-t border-slate-100 bg-white">
                <button
                  onClick={() => openAddModal(date.id)}
                  className="w-full py-2 flex items-center justify-center gap-2 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors border border-emerald-200 border-dashed hover:border-solid"
                >
                  <Plus className="h-4 w-4" />
                  Add Activity
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Event Modal */}
      {isModalOpen && (
        <AddEventModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          initialDate={selectedDate}
          eventToEdit={editingEvent}
          user={user}
          appId={appId}
          db={db}
        />
      )}
    </>
  );
}

// --- Single Event Card Component ---
function EventCard({ event, onDelete, onEdit }) {
  const typeStyle = ACTIVITY_TYPES.find(t => t.id === event.type) || ACTIVITY_TYPES[3];
  const Icon = typeStyle.icon;

  return (
    <div 
      onClick={onEdit}
      className={`relative group p-3 rounded-lg border shadow-sm transition-all hover:shadow-md bg-white border-l-4 cursor-pointer hover:-translate-y-0.5 ${typeStyle.color.replace('bg-', 'border-l-')}`}
    >
      <div className="flex justify-between items-start mb-1">
        <div className="flex items-center gap-1.5 text-slate-500 font-mono text-xs font-semibold bg-slate-100 px-1.5 py-0.5 rounded">
          <Clock className="h-3 w-3" />
          {event.time}
        </div>
        <button 
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 transition-opacity p-1 -mr-2 -mt-2"
          title="Delete"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <h4 className="font-bold text-slate-800 text-sm leading-snug mb-1">{event.title}</h4>
      
      {event.description && (
        <p className="text-xs text-slate-500 mb-2 line-clamp-2">{event.description}</p>
      )}

      <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
        <div className="flex items-center gap-1 text-[10px] font-medium text-slate-400 uppercase tracking-wider">
          <Icon className="h-3 w-3" />
          {typeStyle.label}
        </div>
        <div className="flex items-center gap-1 text-[10px] text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">
           {event.userName ? `By ${event.userName}` : 'Family Plan'}
        </div>
      </div>
    </div>
  );
}

// --- Add/Edit Event Form Modal ---
function AddEventModal({ isOpen, onClose, initialDate, eventToEdit, user, appId, db }) {
  const [formData, setFormData] = useState({
    title: '',
    userName: 'Family Member',
    date: initialDate,
    time: '12:00',
    description: '',
    type: 'fun'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (eventToEdit) {
      setFormData({
        title: eventToEdit.title,
        userName: eventToEdit.userName || 'Family Member',
        date: eventToEdit.date,
        time: eventToEdit.time,
        description: eventToEdit.description || '',
        type: eventToEdit.type || 'fun'
      });
    }
  }, [eventToEdit]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title) return;

    setIsSubmitting(true);
    try {
      if (eventToEdit) {
        // UPDATE existing event
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'calendar_events', eventToEdit.id), {
          ...formData
        });
      } else {
        // CREATE new event
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'calendar_events'), {
          ...formData,
          userId: user.uid, // Still saved in background, but not shown
          createdAt: serverTimestamp()
        });
      }
      onClose();
    } catch (err) {
      console.error("Error saving event:", err);
      alert("Could not save event. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="bg-red-700 px-6 py-4 flex justify-between items-center">
          <h3 className="text-white font-bold text-lg flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            {eventToEdit ? 'Edit Plan' : 'Add Holiday Plan'}
          </h3>
          <button onClick={onClose} className="text-red-100 hover:text-white text-2xl leading-none">&times;</button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Activity Name</label>
            <input
              autoFocus
              type="text"
              required
              placeholder="e.g., Christmas Dinner"
              className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-all"
              value={formData.title}
              onChange={e => setFormData({...formData, title: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Day</label>
              <select
                className="w-full px-4 py-2 rounded-lg border border-slate-300 outline-none bg-white"
                value={formData.date}
                onChange={e => setFormData({...formData, date: e.target.value})}
              >
                {DATES.map(d => (
                  <option key={d.id} value={d.id}>{d.short}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Time</label>
              <input
                type="time"
                required
                className="w-full px-4 py-2 rounded-lg border border-slate-300 outline-none"
                value={formData.time}
                onChange={e => setFormData({...formData, time: e.target.value})}
              />
            </div>
          </div>

          {/* "Who is this?" Field */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Who is this?</label>
            <input
              type="text"
              placeholder="e.g. Mom, Dad, Kids"
              className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-all"
              value={formData.userName}
              onChange={e => setFormData({...formData, userName: e.target.value})}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Type</label>
            <div className="grid grid-cols-4 gap-2">
              {ACTIVITY_TYPES.map(type => {
                const Icon = type.icon;
                const isSelected = formData.type === type.id;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setFormData({...formData, type: type.id})}
                    className={`flex flex-col items-center justify-center p-2 rounded-lg border transition-all ${
                      isSelected 
                        ? 'bg-red-50 border-red-500 text-red-700 ring-1 ring-red-500' 
                        : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-5 w-5 mb-1" />
                    <span className="text-[10px] font-medium">{type.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Notes (Optional)</label>
            <textarea
              rows="2"
              placeholder="Location, what to bring, etc."
              className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-all resize-none"
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
            />
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 transition-colors flex items-center justify-center"
            >
              {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : (eventToEdit ? 'Save Changes' : 'Add to Calendar')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}