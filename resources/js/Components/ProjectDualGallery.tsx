import ConfirmDeleteModal from '@/Components/ConfirmDeleteModal';
import { router } from '@inertiajs/react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { dropZoneClass, isReorderDrag, REORDER_DRAG_TYPE, useFileDrop } from '@/lib/fileDrop';
import {
    GALLERY_ACCEPT,
    IMAGE_ACCEPT,
    isVideoFile,
    isVideoUrl,
    paintVideoThumbnail,
    videoThumbSrc,
} from '@/lib/media';

type ImageItem = {
    path: string;
    url: string;
    name: string;
    room: string;
    type?: 'image' | 'video';
    poster?: string | null;
    poster_url?: string | null;
};

type UploadSlot = {
    file: File;
    poster: File | null;
};

type Props = {
    projectSlug: string;
    gallery: ImageItem[];
    galleryHidden: ImageItem[];
    imageRooms: string[];
    /** When false, room assignment UI is hidden (use the Rooms tab instead). */
    manageRooms?: boolean;
};

function csrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? '';
}

function dropSide(event: { clientX: number; currentTarget: EventTarget }): 'before' | 'after' {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();

    return event.clientX < rect.left + rect.width / 2 ? 'before' : 'after';
}

/** Index in the list after removing `from` and inserting relative to `over`. */
function reorderIndex(from: number, over: number, side: 'before' | 'after'): number {
    let to = side === 'before' ? over : over + 1;
    if (from < to) {
        to -= 1;
    }

    return to;
}

function groupByRoom(
    items: ImageItem[],
    imageRooms: string[],
): { room: string; items: { item: ImageItem; index: number }[] }[] {
    const buckets = new Map<string, { item: ImageItem; index: number }[]>();
    imageRooms.forEach((room) => buckets.set(room, []));

    items.forEach((item, index) => {
        const room = imageRooms.includes(item.room) ? item.room : 'Other';
        if (!buckets.has(room)) {
            buckets.set(room, []);
        }
        buckets.get(room)!.push({ item, index });
    });

    return imageRooms
        .filter((room) => (buckets.get(room)?.length ?? 0) > 0)
        .map((room) => ({ room, items: buckets.get(room)! }));
}

function GalleryPanel({
    label,
    collection,
    items,
    imageRooms,
    manageRooms,
    selected,
    onToggle,
    onSelectAll,
    onClear,
    onUpload,
    onRemove,
    onMove,
    onReorder,
    onPromoteCover,
    onTransfer,
    onAssignRoom,
    transferLabel,
    busy,
    progress,
    inputRef,
}: {
    label: string;
    collection: 'gallery' | 'gallery_hidden';
    items: ImageItem[];
    imageRooms: string[];
    manageRooms: boolean;
    selected: Set<string>;
    onToggle: (path: string) => void;
    onSelectAll: () => void;
    onClear: () => void;
    onUpload: (files: FileList | null) => void;
    onRemove: (path: string) => void;
    onMove: (index: number, direction: -1 | 1) => void;
    onReorder: (from: number, to: number) => void;
    onPromoteCover: (path: string) => void;
    onTransfer: () => void;
    onAssignRoom: (room: string) => void;
    transferLabel: string;
    busy: boolean;
    progress: number;
    inputRef: RefObject<HTMLInputElement>;
}) {
    const selectedCount = items.filter((i) => selected.has(i.path)).length;
    const { dragging, dropProps } = useFileDrop((files) => onUpload(files), busy);
    const dragFrom = useRef<number | null>(null);
    const skipClick = useRef(false);
    const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
    const [dropOver, setDropOver] = useState<{ index: number; side: 'before' | 'after' } | null>(null);

    const clearDrag = () => {
        dragFrom.current = null;
        setDraggingIndex(null);
        setDropOver(null);
    };
    const sections = manageRooms
        ? groupByRoom(items, imageRooms)
        : [{ room: '', items: items.map((item, index) => ({ item, index })) }];

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
                <div>
                    <h3 className="text-sm font-semibold text-slate-900">{label}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                        JPEG, PNG, WebP, MP4, or WebM. Drag a photo onto another to reorder it.
                    </p>
                </div>
                <label className="inline-flex cursor-pointer items-center rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800">
                    {busy ? 'Uploading…' : items.length ? 'Add more' : 'Upload'}
                    <input
                        ref={inputRef}
                        type="file"
                        className="hidden"
                        accept={GALLERY_ACCEPT}
                        multiple
                        disabled={busy}
                        onChange={(e) => {
                            onUpload(e.target.files);
                            e.target.value = '';
                        }}
                    />
                </label>
            </div>

            {items.length > 0 && (
                <div
                    className={`flex flex-wrap items-center gap-2 border-b px-4 py-2.5 ${
                        selectedCount > 0 ? 'border-indigo-100 bg-indigo-50/60' : 'border-slate-100 bg-slate-50/80'
                    }`}
                >
                    <button
                        type="button"
                        onClick={onSelectAll}
                        className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white hover:text-slate-900"
                    >
                        Select all
                    </button>
                    <button
                        type="button"
                        onClick={onClear}
                        className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white hover:text-slate-900"
                    >
                        Clear
                    </button>
                    {selectedCount > 0 && (
                        <>
                            <span className="mx-1 h-4 w-px bg-slate-200" />
                            <span className="text-xs font-medium text-slate-700">{selectedCount} selected</span>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={onTransfer}
                                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                            >
                                {transferLabel}
                            </button>
                            {manageRooms && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs text-slate-500">Room:</span>
                                    {imageRooms.map((room) => (
                                        <button
                                            key={room}
                                            type="button"
                                            disabled={busy}
                                            onClick={() => onAssignRoom(room)}
                                            className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-50 disabled:opacity-50"
                                        >
                                            {room}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            <div
                className={`relative p-4 ${dropZoneClass(dragging)}`}
                onDragEnter={dropProps.onDragEnter}
                onDragOver={(event) => {
                    if (isReorderDrag(event)) {
                        event.preventDefault();
                        if (event.dataTransfer) {
                            event.dataTransfer.dropEffect = 'move';
                        }
                        return;
                    }
                    dropProps.onDragOver(event);
                }}
                onDragLeave={dropProps.onDragLeave}
                onDrop={(event) => {
                    if (!isReorderDrag(event)) {
                        dropProps.onDrop(event);
                        return;
                    }
                    if ((event.target as HTMLElement).closest('[data-gallery-card]')) {
                        return;
                    }
                    event.preventDefault();
                    clearDrag();
                }}
            >
                {dragging && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-lg bg-white/75 text-sm font-medium text-slate-800">
                        Drop to upload
                    </div>
                )}
                {busy && (
                    <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-slate-900 transition-all" style={{ width: `${progress}%` }} />
                    </div>
                )}

                {items.length === 0 ? (
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => inputRef.current?.click()}
                        className="flex h-36 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/50 text-sm text-slate-500 transition hover:border-slate-400 hover:bg-slate-50 disabled:opacity-50"
                    >
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-lg text-slate-400 shadow-sm">
                            +
                        </span>
                        Drop images or videos here or click to browse
                    </button>
                ) : (
                    <div className="space-y-6">
                        {sections.map((section) => (
                            <section key={`${collection}-${section.room || 'all'}`}>
                                {manageRooms && section.room && (
                                    <div className="mb-3 flex items-center gap-3">
                                        <h4 className="text-xs font-semibold tracking-wide text-slate-800">{section.room}</h4>
                                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                                            {section.items.length}
                                        </span>
                                        <div className="h-px flex-1 bg-slate-100" />
                                    </div>
                                )}
                                <div className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3">
                                    {section.items.map(({ item, index }) => {
                                        const isSelected = selected.has(item.path);
                                        const isVideo = item.type === 'video' || isVideoUrl(item.path) || isVideoUrl(item.url);
                                        return (
                                            <div
                                                key={item.path}
                                                data-gallery-card
                                                draggable={!busy}
                                                onDragStart={(event) => {
                                                    const target = event.target as HTMLElement;
                                                    if (target.closest('button, a, input, label')) {
                                                        event.preventDefault();
                                                        return;
                                                    }
                                                    dragFrom.current = index;
                                                    skipClick.current = true;
                                                    setDraggingIndex(index);
                                                    event.dataTransfer.effectAllowed = 'move';
                                                    event.dataTransfer.setData(REORDER_DRAG_TYPE, String(index));
                                                    event.dataTransfer.setData('text/plain', item.path);
                                                    event.stopPropagation();
                                                }}
                                                onDragOver={(event) => {
                                                    if (dragFrom.current === null || busy) {
                                                        return;
                                                    }
                                                    event.preventDefault();
                                                    event.stopPropagation();
                                                    event.dataTransfer.dropEffect = 'move';
                                                    const side = dropSide(event);
                                                    setDropOver((prev) =>
                                                        prev?.index === index && prev.side === side ? prev : { index, side },
                                                    );
                                                }}
                                                onDrop={(event) => {
                                                    if (dragFrom.current === null) {
                                                        return;
                                                    }
                                                    event.preventDefault();
                                                    event.stopPropagation();
                                                    const from = dragFrom.current;
                                                    const to = reorderIndex(from, index, dropSide(event));
                                                    clearDrag();
                                                    if (from !== to) {
                                                        onReorder(from, to);
                                                    }
                                                }}
                                                onDragEnd={() => {
                                                    clearDrag();
                                                    window.setTimeout(() => {
                                                        skipClick.current = false;
                                                    }, 0);
                                                }}
                                                className={`group relative cursor-grab overflow-hidden rounded-xl border bg-white transition active:cursor-grabbing ${
                                                    draggingIndex === index ? 'opacity-40' : ''
                                                } ${
                                                    isSelected
                                                        ? 'border-slate-900 ring-2 ring-slate-900/15'
                                                        : 'border-slate-200 hover:border-slate-300'
                                                } ${
                                                    dropOver?.index === index ? 'ring-2 ring-indigo-500' : ''
                                                }`}
                                            >
                                                {dropOver?.index === index && (
                                                    <span
                                                        className={`pointer-events-none absolute inset-y-0 z-20 w-1.5 bg-indigo-600 ${
                                                            dropOver.side === 'before' ? 'left-0' : 'right-0'
                                                        }`}
                                                    />
                                                )}
                                                <div className="relative aspect-square bg-slate-100">
                                                    <label className="absolute left-2 top-2 z-10 inline-flex size-6 cursor-pointer items-center justify-center rounded-md bg-white/95 shadow-sm ring-1 ring-slate-200/80">
                                                        <input
                                                            type="checkbox"
                                                            className="size-3.5 rounded border-slate-400 text-slate-900 focus:ring-0 focus:ring-offset-0"
                                                            checked={isSelected}
                                                            onChange={() => onToggle(item.path)}
                                                        />
                                                    </label>
                                                    {manageRooms && (
                                                        <span className="absolute bottom-2 left-2 z-10 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                                                            {item.room}
                                                        </span>
                                                    )}
                                                    {isVideo ? (
                                                        <>
                                                            {item.poster_url ? (
                                                                <img
                                                                    src={item.poster_url}
                                                                    alt={item.name}
                                                                    draggable={false}
                                                                    className="h-full w-full cursor-grab object-cover"
                                                                    onClick={() => {
                                                                        if (!skipClick.current) onToggle(item.path);
                                                                    }}
                                                                />
                                                            ) : (
                                                                <video
                                                                    src={videoThumbSrc(item.url)}
                                                                    muted
                                                                    playsInline
                                                                    preload="metadata"
                                                                    draggable={false}
                                                                    className="h-full w-full cursor-grab object-cover"
                                                                    ref={paintVideoThumbnail}
                                                                    onLoadedMetadata={(e) => paintVideoThumbnail(e.currentTarget)}
                                                                    onClick={() => {
                                                                        if (!skipClick.current) onToggle(item.path);
                                                                    }}
                                                                />
                                                            )}
                                                            <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                                                <span className="inline-flex size-9 items-center justify-center rounded-full bg-black/55 text-white shadow-sm">
                                                                    <svg viewBox="0 0 24 24" fill="currentColor" className="ml-0.5 size-4">
                                                                        <path d="M8 5.5v13l11-6.5L8 5.5z" />
                                                                    </svg>
                                                                </span>
                                                            </span>
                                                            <span className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                                                                Video
                                                            </span>
                                                        </>
                                                    ) : (
                                                        <img
                                                            src={item.url}
                                                            alt={item.name}
                                                            draggable={false}
                                                            className="h-full w-full cursor-grab object-cover"
                                                            onClick={() => {
                                                                        if (!skipClick.current) onToggle(item.path);
                                                                    }}
                                                        />
                                                    )}
                                                </div>
                                                <div className="space-y-1 border-t border-slate-100 px-2 py-1.5">
                                                    <p className="truncate text-[11px] text-slate-500" title={item.name}>
                                                        {item.name}
                                                    </p>
                                                    <div className="flex items-center gap-1">
                                                        {!isVideo && (
                                                            <button
                                                                type="button"
                                                                className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                                                onClick={() => onPromoteCover(item.path)}
                                                                disabled={busy}
                                                                title="Swap with cover image"
                                                            >
                                                                Set as cover
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
                                                            onClick={() => onMove(index, -1)}
                                                            disabled={index === 0 || busy}
                                                            title="Move earlier"
                                                        >
                                                            ←
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
                                                            onClick={() => onMove(index, 1)}
                                                            disabled={index === items.length - 1 || busy}
                                                            title="Move later"
                                                        >
                                                            →
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-rose-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                                                            onClick={() => onRemove(item.path)}
                                                            disabled={busy}
                                                            title="Remove"
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>
                        ))}
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => inputRef.current?.click()}
                            className="flex h-16 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 text-xs font-medium text-slate-500 transition hover:border-slate-400 hover:bg-slate-50 disabled:opacity-50"
                        >
                            <span className="text-base leading-none">+</span>
                            Add more images or videos
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function ProjectDualGallery({
    projectSlug,
    gallery,
    galleryHidden,
    imageRooms,
    manageRooms = true,
}: Props) {
    const [galleryItems, setGalleryItems] = useState(gallery);
    const [hiddenItems, setHiddenItems] = useState(galleryHidden);
    const [selectedGallery, setSelectedGallery] = useState<Set<string>>(new Set());
    const [selectedHidden, setSelectedHidden] = useState<Set<string>>(new Set());
    const [busy, setBusy] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [posterPrompt, setPosterPrompt] = useState<{
        collection: 'gallery' | 'gallery_hidden';
        slots: UploadSlot[];
    } | null>(null);
    const [pendingDelete, setPendingDelete] = useState<{
        collection: 'gallery' | 'gallery_hidden';
        path: string;
    } | null>(null);
    const galleryInputRef = useRef<HTMLInputElement>(null);
    const hiddenInputRef = useRef<HTMLInputElement>(null);

    const base = `/admin/projects/${projectSlug}/images`;
    const rooms = imageRooms.length ? imageRooms : ['Living', 'Kitchen', 'Dining', 'Bedroom', 'Bathroom', 'Outdoor', 'Other'];

    useEffect(() => {
        setGalleryItems(gallery);
        setHiddenItems(galleryHidden);
    }, [gallery, galleryHidden]);

    /** Stay under PHP max_file_uploads (often 20) by uploading in batches. */
    const UPLOAD_CHUNK = 15;

    const uploadChunk = (collection: 'gallery' | 'gallery_hidden', chunk: UploadSlot[]) =>
        new Promise<{ images: ImageItem[]; message?: string }>((resolve, reject) => {
            const form = new FormData();
            chunk.forEach((slot, index) => {
                form.append('files[]', slot.file);
                form.append('rooms[]', 'Other');
                if (slot.poster) {
                    form.append(`posters[${index}]`, slot.poster);
                }
            });
            form.append('collection', collection);

            const xhr = new XMLHttpRequest();
            xhr.open('POST', base);
            xhr.setRequestHeader('X-CSRF-TOKEN', csrfToken());
            xhr.setRequestHeader('Accept', 'application/json');
            xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
            xhr.upload.onprogress = (event) => {
                if (event.lengthComputable) {
                    setProgress(Math.round((event.loaded / event.total) * 100));
                }
            };
            xhr.onload = () => {
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        const json = JSON.parse(xhr.responseText);
                        resolve({
                            images: (json.images ?? []) as ImageItem[],
                            message: json.message,
                        });
                    } catch {
                        resolve({ images: [] });
                    }
                } else {
                    let detail = 'upload_failed';
                    try {
                        const json = JSON.parse(xhr.responseText);
                        detail = json.message || Object.values(json.errors || {}).flat()[0] || detail;
                    } catch {
                        // keep default
                    }
                    reject(new Error(String(detail)));
                }
            };
            xhr.onerror = () => reject(new Error('network'));
            xhr.send(form);
        });

    const runUpload = async (collection: 'gallery' | 'gallery_hidden', slots: UploadSlot[]) => {
        setBusy(true);
        setError('');
        setProgress(0);
        setMessage(`Uploading 0 / ${slots.length}…`);

        try {
            let lastImages: ImageItem[] | null = null;
            for (let i = 0; i < slots.length; i += UPLOAD_CHUNK) {
                const chunk = slots.slice(i, i + UPLOAD_CHUNK);
                const done = Math.min(i + chunk.length, slots.length);
                setMessage(`Uploading ${done} / ${slots.length}…`);
                const result = await uploadChunk(collection, chunk);
                lastImages = result.images;
                if (collection === 'gallery') setGalleryItems(result.images);
                else setHiddenItems(result.images);
                setProgress(Math.round((done / slots.length) * 100));
            }
            setMessage(
                lastImages
                    ? `Uploaded ${slots.length} file${slots.length === 1 ? '' : 's'}.`
                    : 'Uploaded.',
            );
        } catch (err) {
            setError(
                err instanceof Error && err.message === 'network'
                    ? 'Network error during upload.'
                    : err instanceof Error
                      ? err.message
                      : 'Upload failed. Use jpg/png/webp/mp4/webm under 100MB.',
            );
        } finally {
            setBusy(false);
        }
    };

    const upload = async (collection: 'gallery' | 'gallery_hidden', files: FileList | null) => {
        if (!files?.length) return;
        const all = Array.from(files);
        const slots: UploadSlot[] = all.map((file) => ({ file, poster: null }));
        const needsPoster = slots.some((slot) => isVideoFile(slot.file));
        if (needsPoster) {
            setPosterPrompt({ collection, slots });
            return;
        }
        await runUpload(collection, slots);
    };

    const confirmPosterPrompt = async () => {
        if (!posterPrompt) return;
        const missing = posterPrompt.slots.find((slot) => isVideoFile(slot.file) && !slot.poster);
        if (missing) {
            setError(`Please choose a cover image for “${missing.file.name}”.`);
            return;
        }
        const { collection, slots } = posterPrompt;
        setPosterPrompt(null);
        await runUpload(collection, slots);
    };

    const remove = async (collection: 'gallery' | 'gallery_hidden', path: string) => {
        const res = await fetch(base, {
            method: 'DELETE',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
                'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify({ path, collection }),
        });
        if (!res.ok) {
            setError('Could not delete image.');
            return;
        }
        if (collection === 'gallery') {
            setGalleryItems((prev) => prev.filter((i) => i.path !== path));
            setSelectedGallery((prev) => {
                const next = new Set(prev);
                next.delete(path);
                return next;
            });
        } else {
            setHiddenItems((prev) => prev.filter((i) => i.path !== path));
            setSelectedHidden((prev) => {
                const next = new Set(prev);
                next.delete(path);
                return next;
            });
        }
        setMessage('Image deleted.');
    };

    const reorder = async (collection: 'gallery' | 'gallery_hidden', items: ImageItem[], index: number, direction: -1 | 1) => {
        await moveItem(collection, items, index, index + direction);
    };

    const moveItem = async (collection: 'gallery' | 'gallery_hidden', items: ImageItem[], from: number, to: number) => {
        if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
            return;
        }
        const next = [...items];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        if (collection === 'gallery') setGalleryItems(next);
        else setHiddenItems(next);

        const res = await fetch(`${base}/reorder`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
                'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify({
                collection,
                ordered_paths: next.map((i) => i.path),
            }),
        });
        if (!res.ok) {
            setError('Could not reorder images.');
            if (collection === 'gallery') setGalleryItems(items);
            else setHiddenItems(items);
        }
    };

    const transfer = async (from: 'gallery' | 'gallery_hidden', to: 'gallery' | 'gallery_hidden') => {
        const selected = from === 'gallery' ? selectedGallery : selectedHidden;
        if (!selected.size) return;

        setBusy(true);
        setError('');
        const res = await fetch(`${base}/transfer`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
                'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify({
                from,
                to,
                paths: Array.from(selected),
            }),
        });
        setBusy(false);

        if (!res.ok) {
            setError('Could not move images.');
            return;
        }

        const json = (await res.json()) as {
            gallery: ImageItem[];
            gallery_hidden: ImageItem[];
            message?: string;
        };
        setGalleryItems(json.gallery ?? []);
        setHiddenItems(json.gallery_hidden ?? []);
        setSelectedGallery(new Set());
        setSelectedHidden(new Set());
        setMessage(json.message ?? 'Images moved.');
    };

    const assignRoom = async (collection: 'gallery' | 'gallery_hidden', selected: Set<string>, room: string) => {
        if (!selected.size) return;
        setBusy(true);
        setError('');
        const res = await fetch(`${base}/rooms`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
                'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify({
                collection,
                updates: Array.from(selected).map((path) => ({ path, room })),
            }),
        });
        setBusy(false);

        if (!res.ok) {
            setError('Could not update rooms.');
            return;
        }

        const json = (await res.json()) as {
            gallery: ImageItem[];
            gallery_hidden: ImageItem[];
            message?: string;
        };
        setGalleryItems(json.gallery ?? []);
        setHiddenItems(json.gallery_hidden ?? []);
        setSelectedGallery(new Set());
        setSelectedHidden(new Set());
        setMessage(json.message ?? 'Rooms updated.');
    };

    const promoteCover = async (collection: 'gallery' | 'gallery_hidden', path: string) => {
        setBusy(true);
        setError('');
        const res = await fetch(`${base}/promote-cover`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
                'X-Requested-With': 'XMLHttpRequest',
            },
            body: JSON.stringify({ collection, path }),
        });
        setBusy(false);

        if (!res.ok) {
            setError('Could not set image as cover.');
            return;
        }

        const json = (await res.json()) as {
            gallery: ImageItem[];
            gallery_hidden: ImageItem[];
            message?: string;
        };
        setGalleryItems(json.gallery ?? []);
        setHiddenItems(json.gallery_hidden ?? []);
        setSelectedGallery((prev) => {
            const next = new Set(prev);
            next.delete(path);
            return next;
        });
        setSelectedHidden((prev) => {
            const next = new Set(prev);
            next.delete(path);
            return next;
        });
        setMessage(json.message ?? 'Cover updated.');
        router.reload();
    };

    return (
        <div className="space-y-4">
            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
            {message && <p className="text-xs text-emerald-700">{message}</p>}
            <GalleryPanel
                label="Gallery"
                collection="gallery"
                items={galleryItems}
                imageRooms={rooms}
                manageRooms={manageRooms}
                selected={selectedGallery}
                onToggle={(path) =>
                    setSelectedGallery((prev) => {
                        const next = new Set(prev);
                        if (next.has(path)) next.delete(path);
                        else next.add(path);
                        return next;
                    })
                }
                onSelectAll={() => setSelectedGallery(new Set(galleryItems.map((i) => i.path)))}
                onClear={() => setSelectedGallery(new Set())}
                onUpload={(files) => upload('gallery', files)}
                onRemove={(path) => setPendingDelete({ collection: 'gallery', path })}
                onMove={(index, dir) => reorder('gallery', galleryItems, index, dir)}
                onReorder={(from, to) => moveItem('gallery', galleryItems, from, to)}
                onPromoteCover={(path) => promoteCover('gallery', path)}
                onTransfer={() => transfer('gallery', 'gallery_hidden')}
                onAssignRoom={(room) => assignRoom('gallery', selectedGallery, room)}
                transferLabel="Move to hidden"
                busy={busy}
                progress={progress}
                inputRef={galleryInputRef}
            />
            <GalleryPanel
                label="Hidden gallery"
                collection="gallery_hidden"
                items={hiddenItems}
                imageRooms={rooms}
                manageRooms={manageRooms}
                selected={selectedHidden}
                onToggle={(path) =>
                    setSelectedHidden((prev) => {
                        const next = new Set(prev);
                        if (next.has(path)) next.delete(path);
                        else next.add(path);
                        return next;
                    })
                }
                onSelectAll={() => setSelectedHidden(new Set(hiddenItems.map((i) => i.path)))}
                onClear={() => setSelectedHidden(new Set())}
                onUpload={(files) => upload('gallery_hidden', files)}
                onRemove={(path) => setPendingDelete({ collection: 'gallery_hidden', path })}
                onMove={(index, dir) => reorder('gallery_hidden', hiddenItems, index, dir)}
                onReorder={(from, to) => moveItem('gallery_hidden', hiddenItems, from, to)}
                onPromoteCover={(path) => promoteCover('gallery_hidden', path)}
                onTransfer={() => transfer('gallery_hidden', 'gallery')}
                onAssignRoom={(room) => assignRoom('gallery_hidden', selectedHidden, room)}
                transferLabel="Move to gallery"
                busy={busy}
                progress={progress}
                inputRef={hiddenInputRef}
            />

            <ConfirmDeleteModal
                show={pendingDelete !== null}
                onCancel={() => setPendingDelete(null)}
                onConfirm={() => {
                    if (!pendingDelete) {
                        return;
                    }
                    const { collection, path } = pendingDelete;
                    setPendingDelete(null);
                    void remove(collection, path);
                }}
            />

            {posterPrompt && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
                    <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl">
                        <h3 className="text-base font-semibold text-slate-900">Cover image required</h3>
                        <p className="mt-1 text-sm text-slate-600">
                            Videos need a cover image that shows in the gallery before playback.
                        </p>
                        <div className="mt-4 max-h-72 space-y-3 overflow-y-auto">
                            {posterPrompt.slots.map((slot, index) =>
                                isVideoFile(slot.file) ? (
                                    <div
                                        key={`${slot.file.name}-${index}`}
                                        className="rounded-lg border border-slate-200 p-3"
                                    >
                                        <p className="truncate text-sm font-medium text-slate-800" title={slot.file.name}>
                                            {slot.file.name}
                                        </p>
                                        <label className="mt-2 flex cursor-pointer items-center justify-between gap-3 rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-600 hover:border-slate-400">
                                            <span>{slot.poster ? slot.poster.name : 'Choose cover image (JPEG, PNG, WebP)'}</span>
                                            <input
                                                type="file"
                                                className="hidden"
                                                accept={IMAGE_ACCEPT}
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0] ?? null;
                                                    setPosterPrompt((prev) => {
                                                        if (!prev) return prev;
                                                        const next = [...prev.slots];
                                                        next[index] = { ...next[index], poster: file };
                                                        return { ...prev, slots: next };
                                                    });
                                                    e.target.value = '';
                                                }}
                                            />
                                        </label>
                                    </div>
                                ) : null,
                            )}
                        </div>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                                onClick={() => setPosterPrompt(null)}
                                disabled={busy}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                                onClick={() => void confirmPosterPrompt()}
                                disabled={busy}
                            >
                                Upload
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
