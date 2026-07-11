import { Request, Response, NextFunction } from 'express';
import { prisma } from '../database/client';
import { logger } from '../utils/logger';

function paramId(req: Request): string {
  return typeof req.params.id === 'string' ? req.params.id : '';
}

export async function getTickets(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status, priority, limit: limitParam = '50', offset: offsetParam = '0' } = req.query;
    const limit = typeof limitParam === 'string' ? limitParam : '50';
    const offset = typeof offsetParam === 'string' ? offsetParam : '0';

    const where: Record<string, unknown> = {};
    if (status && typeof status === 'string') where.status = status;
    if (priority && typeof priority === 'string') where.priority = priority;

    const tickets = await prisma.ticket.findMany({
      where,
      take: Math.min(parseInt(limit, 10) || 50, 200),
      skip: parseInt(offset, 10) || 0,
      orderBy: { createdAt: 'desc' },
    });

    const total = await prisma.ticket.count({ where });

    res.json({
      success: true,
      data: { tickets, total, limit: parseInt(limit, 10) || 50, offset: parseInt(offset, 10) || 0 },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
}

export async function getTicketById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = paramId(req);
    const ticket = await prisma.ticket.findUnique({ where: { id } });

    if (!ticket) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Ticket not found' },
        timestamp: new Date().toISOString(),
      });
      return;
    }

    res.json({
      success: true,
      data: ticket,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
}

export async function updateTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = paramId(req);
    const { status, priority, assignedTo } = req.body;

    const existing = await prisma.ticket.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Ticket not found' },
        timestamp: new Date().toISOString(),
      });
      return;
    }

    const ticket = await prisma.ticket.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(priority && { priority }),
        ...(assignedTo !== undefined && { assignedTo }),
      },
    });

    res.json({
      success: true,
      data: ticket,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
}
