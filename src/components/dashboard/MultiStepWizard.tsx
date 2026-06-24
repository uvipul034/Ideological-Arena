import { useState } from 'react';
import { Plus, X, ChevronRight, ChevronLeft, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { supabase } from '@/db/supabase';

interface WizardData {
  email: string;
  phone: string;
  age: string;
  location: string;
  quadrant: string;
}

const EMPTY: WizardData = { email: '', phone: '', age: '', location: '', quadrant: '' };

function validateStep(step: number, data: WizardData): Record<string, string> {
  const errors: Record<string, string> = {};
  if (step === 0) {
    if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'Valid email required';
  }
  if (step === 1) {
    const age = parseInt(data.age);
    if (!data.age || isNaN(age) || age < 13 || age > 120) errors.age = 'Age must be 13–120';
    if (!data.location.trim()) errors.location = 'Location is required';
    if (!data.quadrant) errors.quadrant = 'Please select a quadrant';
  }
  return errors;
}

const STEPS = ['Contact Info', 'Demographics', 'Final Review'];

export function MultiStepWizard() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [data, setData] = useState<WizardData>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const set = (k: keyof WizardData) => (v: string) => {
    setData(d => ({ ...d, [k]: v }));
    setErrors(e => { const ne = { ...e }; delete ne[k]; return ne; });
  };

  const next = () => {
    const e = validateStep(step, data);
    if (Object.keys(e).length) { setErrors(e); return; }
    setStep(s => s + 1);
  };

  const back = () => setStep(s => s - 1);

  const discard = () => {
    if ((data.email || data.age || data.location) && !window.confirm('Discard unsaved changes?')) return;
    setOpen(false);
    setStep(0);
    setData(EMPTY);
    setErrors({});
  };

  const submit = async () => {
    setSubmitting(true);
    // Optimistic toast
    const toastId = toast.loading('Saving your information…');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('activities').insert({
          user_id: user.id,
          action_type: 'wizard_submission',
          description: `Completed data entry wizard (${data.location}, Q:${data.quadrant})`,
          metadata: { email: data.email, phone: data.phone, age: data.age, location: data.location, quadrant: data.quadrant },
        });
      }
      toast.success('Information saved successfully!', { id: toastId });
      setOpen(false);
      setStep(0);
      setData(EMPTY);
    } catch (err) {
      toast.error('Failed to save. Please try again.', { id: toastId });
    } finally {
      setSubmitting(false);
    }
  };

  const FieldError = ({ field }: { field: string }) =>
    errors[field] ? <p className="text-[11px] text-destructive mt-1">{errors[field]}</p> : null;

  return (
    <>
      {/* FAB */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 h-12 w-12 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center"
        title="Open Data Entry Wizard"
      >
        <Plus className="h-5 w-5" />
      </button>

      <Dialog open={open} onOpenChange={o => { if (!o) discard(); }}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Data Entry Wizard</DialogTitle>
          </DialogHeader>

          {/* Step indicator */}
          <div className="space-y-2">
            <div className="flex items-center gap-0">
              {STEPS.map((s, i) => (
                <div key={i} className="flex items-center flex-1 last:flex-none">
                  <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 transition-colors ${
                    i < step ? 'bg-primary text-primary-foreground' :
                    i === step ? 'bg-primary text-primary-foreground ring-2 ring-primary/30' :
                    'bg-muted text-muted-foreground'
                  }`}>
                    {i < step ? <Check className="h-3 w-3" /> : i + 1}
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className={`h-0.5 flex-1 mx-1 transition-colors ${i < step ? 'bg-primary' : 'bg-muted'}`} />
                  )}
                </div>
              ))}
            </div>
            <Progress value={(step / (STEPS.length - 1)) * 100} className="h-1" />
            <p className="text-xs text-muted-foreground">Step {step + 1} of {STEPS.length}: <span className="font-medium text-foreground">{STEPS[step]}</span></p>
          </div>

          {/* Step 0: Contact Info */}
          {step === 0 && (
            <div className="space-y-3">
              <div>
                <Label className="text-xs font-medium">Email <span className="text-destructive">*</span></Label>
                <Input value={data.email} onChange={e => set('email')(e.target.value)} placeholder="you@example.com" className="h-8 text-sm mt-1" />
                <FieldError field="email" />
              </div>
              <div>
                <Label className="text-xs font-medium">Phone <span className="text-muted-foreground">(optional)</span></Label>
                <Input value={data.phone} onChange={e => set('phone')(e.target.value)} placeholder="+1 (555) 000-0000" className="h-8 text-sm mt-1" />
              </div>
            </div>
          )}

          {/* Step 1: Demographics */}
          {step === 1 && (
            <div className="space-y-3">
              <div>
                <Label className="text-xs font-medium">Age <span className="text-destructive">*</span></Label>
                <Input value={data.age} onChange={e => set('age')(e.target.value)} placeholder="18" type="number" min={13} max={120} className="h-8 text-sm mt-1" />
                <FieldError field="age" />
              </div>
              <div>
                <Label className="text-xs font-medium">Location <span className="text-destructive">*</span></Label>
                <Input value={data.location} onChange={e => set('location')(e.target.value)} placeholder="City, Country" className="h-8 text-sm mt-1" />
                <FieldError field="location" />
              </div>
              <div>
                <Label className="text-xs font-medium">Quadrant Preference <span className="text-destructive">*</span></Label>
                <Select value={data.quadrant} onValueChange={set('quadrant')}>
                  <SelectTrigger className="h-8 text-sm mt-1">
                    <SelectValue placeholder="Select quadrant…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DDS">DDS</SelectItem>
                    <SelectItem value="PNS">PNS</SelectItem>
                    <SelectItem value="CML">CML</SelectItem>
                    <SelectItem value="MV">MV</SelectItem>
                  </SelectContent>
                </Select>
                <FieldError field="quadrant" />
              </div>
            </div>
          )}

          {/* Step 2: Review */}
          {step === 2 && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground mb-3">Review your information before submitting.</p>
              {[
                { label: 'Email', value: data.email, editStep: 0 },
                { label: 'Phone', value: data.phone || '—', editStep: 0 },
                { label: 'Age', value: data.age, editStep: 1 },
                { label: 'Location', value: data.location, editStep: 1 },
                { label: 'Quadrant', value: data.quadrant, editStep: 1 },
              ].map(({ label, value, editStep }) => (
                <div key={label} className="flex items-center justify-between rounded-md bg-muted/30 px-3 py-2">
                  <div>
                    <p className="text-[10px] text-muted-foreground">{label}</p>
                    <p className="text-sm font-medium">{value}</p>
                  </div>
                  <button onClick={() => setStep(editStep)} className="text-[10px] text-primary hover:underline">Edit</button>
                </div>
              ))}
            </div>
          )}

          {/* Nav */}
          <div className="flex justify-between pt-1">
            <Button variant="outline" size="sm" onClick={discard} className="h-8 text-xs">
              <X className="h-3 w-3 mr-1" /> Cancel
            </Button>
            <div className="flex gap-2">
              {step > 0 && (
                <Button variant="outline" size="sm" onClick={back} className="h-8 text-xs">
                  <ChevronLeft className="h-3 w-3 mr-1" /> Back
                </Button>
              )}
              {step < 2
                ? <Button size="sm" onClick={next} className="h-8 text-xs">Next <ChevronRight className="h-3 w-3 ml-1" /></Button>
                : <Button size="sm" onClick={submit} disabled={submitting} className="h-8 text-xs">
                    {submitting ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Check className="h-3 w-3 mr-1" />}
                    Submit
                  </Button>
              }
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
