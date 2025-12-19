/**
 * SAM 3D API Service with Detailed Logging
 * All API calls go through this service for consistent error handling and logging
 */

// Logging utility - catches all API activity
const log = {
  info: (context: string, message: string, data?: any) => {
    console.log(`[API:${context}] ℹ️  ${message}`, data || '');
  },
  success: (context: string, message: string, data?: any) => {
    console.log(`[API:${context}] ✅ ${message}`, data || '');
  },
  error: (context: string, message: string, error?: any) => {
    console.error(`[API:${context}] ❌ ${message}`, error || '');
  },
  warn: (context: string, message: string, data?: any) => {
    console.warn(`[API:${context}] ⚠️  ${message}`, data || '');
  },
};

export interface SMPLParams {
    betas: number[];          // [10] Body shape
    body_pose: number[];      // [69] Joint rotations
    global_orient: number[];  // [3] Root orientation
    transl: number[];         // [3] Root position
    vertices?: number[][];    // [V, 3] Vertex positions (optional, for rendering)
}

export interface VideoProcessResponse {
    success: boolean;
    num_frames: number;
    num_smpl_params: number;
    temporal_smoothing_applied: boolean;
    smoothing_summary: {
        total_frames: number;
        phases_applied: string[];
        preset: string;
        jitter_reduction_pct?: number;
        footskates_detected?: number;
    };
    smpl_sequence: SMPLParams[];
}

// Call backend API directly (CORS is configured on backend)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8000';

// Log configuration on module load
log.info('Config', `Backend API: ${API_BASE_URL}`);

export async function checkHealth(): Promise<boolean> {
    const context = 'Health';
    const url = `${API_BASE_URL}/health`;

    log.info(context, `Checking health at: ${url}`);

    try {
        const startTime = performance.now();
        const response = await fetch(url, {
            headers: { 'Accept': 'application/json' }
        });

        const duration = performance.now() - startTime;

        log.info(context, `Response received in ${duration.toFixed(0)}ms`, {
            status: response.status,
            statusText: response.statusText,
            ok: response.ok,
        });

        if (!response.ok) {
            const errorText = await response.text();
            log.error(context, `HTTP ${response.status}: ${response.statusText}`, errorText);
            return false;
        }

        const data = await response.json();
        log.success(context, 'Health check successful', data);

        return data.status === 'healthy';
    } catch (error: any) {
        log.error(context, 'Health check failed', {
            message: error.message,
            name: error.name,
            stack: error.stack,
        });
        return false;
    }
}

export async function processBodyVideo(
    videoFile: File,
    options: {
        maxFrames?: number;
        preset?: 'conservative' | 'balanced' | 'responsive';
        applySmoothing?: boolean;
    } = {}
): Promise<VideoProcessResponse> {
    const context = 'ProcessVideo';
    const url = `${API_BASE_URL}/sam3d/body/predict_video`;

    log.info(context, 'Starting video processing', {
        fileName: videoFile.name,
        fileSize: `${(videoFile.size / 1024 / 1024).toFixed(2)} MB`,
        fileType: videoFile.type,
        options,
    });

    const formData = new FormData();
    formData.append('video', videoFile);

    if (options.maxFrames) {
        formData.append('max_frames', options.maxFrames.toString());
        log.info(context, `Limiting to ${options.maxFrames} frames`);
    }

    if (options.preset) {
        formData.append('preset', options.preset);
        log.info(context, `Using preset: ${options.preset}`);
    }

    if (options.applySmoothing !== undefined) {
        formData.append('apply_temporal_smoothing', options.applySmoothing.toString());
        log.info(context, `Temporal smoothing: ${options.applySmoothing ? 'enabled' : 'disabled'}`);
    }

    log.info(context, `Sending POST to: ${url}`);

    try {
        const startTime = performance.now();
        const response = await fetch(url, {
            method: 'POST',
            body: formData,
        });

        const duration = performance.now() - startTime;

        log.info(context, `Response received in ${(duration / 1000).toFixed(1)}s`, {
            status: response.status,
            statusText: response.statusText,
        });

        if (!response.ok) {
            // Read response body only once as text, then try to parse as JSON
            const errorText = await response.text();
            let errorMessage = `HTTP error! status: ${response.status}`;
            let errorData: any = errorText;

            try {
                errorData = JSON.parse(errorText);
                if (errorData.detail) {
                    errorMessage = errorData.detail;
                }
            } catch (e) {
                // Response is not JSON, use text as-is
                errorMessage = errorText || errorMessage;
            }

            log.error(context, `HTTP ${response.status}: ${response.statusText}`, errorData);
            throw new Error(errorMessage);
        }

        const data = await response.json();
        log.success(context, 'Video processed successfully', {
            frames: data.num_frames,
            smoothingApplied: data.temporal_smoothing_applied,
            jitterReduction: data.smoothing_summary?.jitter_reduction_pct,
        });

        return data;
    } catch (error: any) {
        log.error(context, 'Video processing failed', {
            message: error.message,
            name: error.name,
        });
        throw error;
    }
}
