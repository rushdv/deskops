import { Request, Response } from 'express';
import { WebhookService } from '../services/webhook.service.js';

export const receiveInboundEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { from, to, subject, text, html } = req.body ?? {};

    if (!from || typeof from !== 'string' || from.trim().length === 0) {
      res.status(400).json({
        success: false,
        error: { code: 'ERR_VALIDATION_FAILED', message: 'Field "from" is required' },
      });
      return;
    }

    if (!subject || typeof subject !== 'string' || subject.trim().length === 0) {
      res.status(400).json({
        success: false,
        error: { code: 'ERR_VALIDATION_FAILED', message: 'Field "subject" is required' },
      });
      return;
    }

    const result = await WebhookService.handleInboundEmail({ from, to, subject, text, html });
    const statusCode = result.action === 'CREATED_TICKET' ? 201 : 200;

    res.status(statusCode).json({
      success: true,
      data: result,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: {
        code: 'ERR_WEBHOOK_PROCESSING_FAILED',
        message: err instanceof Error ? err.message : 'Failed to process inbound email',
      },
    });
  }
};
