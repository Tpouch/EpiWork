import { useState } from 'react';
import { Check } from 'lucide-react';
import Modal from './Modal';
import StarRating from './StarRating';
import { Button, ButtonNub } from './ui/button';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { useAsyncAction } from '@/lib/useAsyncAction';

export default function FinishModal({ open, workshopTitle, awaitingReview, canRate, onSend, onClose }) {
  const [rating, setRating] = useState(null);
  const [comment, setComment] = useState('');
  const { busy, error, run } = useAsyncAction(onSend);

  async function send() {
    const saved = await run({ rating, comment });
    if (saved) onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Workshop finished!">
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
            <Check className="size-5" strokeWidth={2} />
          </span>
          <p className="text-[15px] text-ink-2">
            Well done, you finished <strong className="font-semibold text-ink">{workshopTitle}</strong>.
          </p>
        </div>
        {awaitingReview && (
          <p className="rounded-field bg-review-soft px-4 py-3 text-sm font-medium text-review">
            Your last answer is waiting for review.
          </p>
        )}
        {canRate ? (
          <>
            <div className="flex flex-col items-center gap-2 rounded-panel bg-sunken py-4">
              <p id="finish-rating-label" className="text-sm font-semibold">How was this workshop?</p>
              <StarRating value={rating} onChange={setRating} labelledBy="finish-rating-label" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="finish-comment">
                Comment <span className="font-normal text-ink-3">(optional)</span>
              </Label>
              <Textarea
                id="finish-comment"
                rows={3}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What worked, what was confusing..."
              />
            </div>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <div className="flex items-center justify-between gap-2">
              <Button variant="ghost" onClick={onClose}>Skip</Button>
              <Button onClick={send} disabled={!rating || busy} className="pr-1.5">
                Send
                <ButtonNub />
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-ink-3">Rating is open to students who joined the live session.</p>
            <div className="flex justify-end">
              <Button onClick={onClose}>Close</Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
