import { useEffect, useRef, useState, type DragEventHandler } from 'react';

function dragHasFiles(event: Parameters<DragEventHandler>[0]): boolean {
    const types = event.dataTransfer?.types;
    if (!types) {
        return false;
    }

    return Array.from(types).includes('Files');
}

export function useFileDrop(onFiles: (files: FileList) => void, disabled = false) {
    const [dragging, setDragging] = useState(false);
    const depth = useRef(0);

    useEffect(() => {
        if (!disabled) {
            return;
        }

        depth.current = 0;
        setDragging(false);
    }, [disabled]);

    const onDragEnter: DragEventHandler = (event) => {
        if (disabled || !dragHasFiles(event)) {
            return;
        }

        event.preventDefault();
        depth.current += 1;
        setDragging(true);
    };

    const onDragOver: DragEventHandler = (event) => {
        if (disabled || !dragHasFiles(event)) {
            return;
        }

        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
    };

    const onDragLeave: DragEventHandler = (event) => {
        if (disabled || !dragHasFiles(event)) {
            return;
        }

        event.preventDefault();
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) {
            setDragging(false);
        }
    };

    const onDrop: DragEventHandler = (event) => {
        event.preventDefault();
        event.stopPropagation();
        depth.current = 0;
        setDragging(false);

        if (disabled) {
            return;
        }

        const files = event.dataTransfer?.files;
        if (files?.length) {
            onFiles(files);
        }
    };

    return {
        dragging,
        dropProps: { onDragEnter, onDragOver, onDragLeave, onDrop },
    };
}

export function dropZoneClass(dragging: boolean): string {
    return dragging ? 'ring-2 ring-inset ring-slate-900 bg-slate-50' : '';
}
