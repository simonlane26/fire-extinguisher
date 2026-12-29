import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

// Fields a client may set on an inventory item — excludes tenantId, id,
// createdAt/updatedAt. Used for both create and update so neither can be
// used to smuggle in a different tenantId via the request body.
const EDITABLE_ITEM_FIELDS = [
  'partNumber', 'partName', 'category', 'description', 'unitPrice',
  'customerPrice', 'quantityInStock', 'minStockLevel', 'supplier',
  'supplierPartNo', 'location', 'notes',
] as const;

function pickItemFields(data: Record<string, unknown>): Record<string, unknown> {
  const picked: Record<string, unknown> = {};
  for (const key of EDITABLE_ITEM_FIELDS) {
    if (data[key] !== undefined) picked[key] = data[key];
  }
  return picked;
}

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  // ===== INVENTORY ITEMS =====

  async findAllItems(tenantId: string) {
    return this.prisma.inventoryItem.findMany({
      where: { tenantId },
      include: {
        _count: {
          select: { usages: true }
        }
      },
      orderBy: { partName: 'asc' }
    });
  }

  async findOneItem(tenantId: string, id: string) {
    const item = await this.prisma.inventoryItem.findFirst({
      where: { id, tenantId },
      include: {
        usages: {
          orderBy: { usedAt: 'desc' },
          take: 10 // Last 10 usages
        }
      }
    });
    // A bare `null` return makes Nest's Express adapter send a genuinely
    // empty response body (not the JSON text "null"), which breaks any
    // client calling res.json() on what looks like a 200 response.
    if (!item) throw new NotFoundException('Inventory item not found');
    return item;
  }

  async createItem(tenantId: string, data: any) {
    return this.prisma.inventoryItem.create({
      data: {
        ...pickItemFields(data),
        tenantId,
      } as any,
    });
  }

  async updateItem(tenantId: string, id: string, data: any) {
    // Verify ownership
    const item = await this.prisma.inventoryItem.findFirst({
      where: { id, tenantId },
    });
    if (!item) throw new Error('Item not found');

    return this.prisma.inventoryItem.update({
      where: { id, tenantId },
      data: pickItemFields(data),
    });
  }

  async deleteItem(tenantId: string, id: string) {
    // Verify ownership
    const item = await this.prisma.inventoryItem.findFirst({
      where: { id, tenantId },
    });
    if (!item) throw new Error('Item not found');

    return this.prisma.inventoryItem.delete({
      where: { id, tenantId },
    });
  }

  // Get low stock items
  async getLowStockItems(tenantId: string) {
    // Fetch all items and filter in memory since Prisma doesn't support column comparison
    const items = await this.prisma.inventoryItem.findMany({
      where: { tenantId },
      orderBy: { quantityInStock: 'asc' }
    });

    return items.filter(item => item.quantityInStock <= item.minStockLevel);
  }

  // Get available extinguisher types from inventory
  async getExtinguisherTypes(tenantId: string) {
    const extinguishers = await this.prisma.inventoryItem.findMany({
      where: {
        tenantId,
        category: 'Extinguisher',
        quantityInStock: { gt: 0 } // Only show types that are in stock
      },
      select: {
        supplierPartNo: true, // This contains the extinguisher type
        partName: true,
        quantityInStock: true,
      },
      orderBy: { supplierPartNo: 'asc' }
    });

    // Return unique types with stock count
    return extinguishers
      .filter(e => e.supplierPartNo) // Filter out null/undefined
      .map(e => ({
        type: e.supplierPartNo!.trim(),
        name: e.partName,
        stock: e.quantityInStock,
      }));
  }

  // ===== PART USAGE =====

  async recordUsage(tenantId: string, data: {
    inventoryItemId: string;
    extinguisherId?: string;
    inspectionId?: string;
    quantityUsed: number;
    usedBy?: string;
    notes?: string;
  }) {
    // Verify item exists and belongs to tenant
    const item = await this.prisma.inventoryItem.findFirst({
      where: { id: data.inventoryItemId, tenantId }
    });
    if (!item) throw new Error('Inventory item not found');

    // Check stock availability
    if (item.quantityInStock < data.quantityUsed) {
      throw new Error(`Insufficient stock. Available: ${item.quantityInStock}, Requested: ${data.quantityUsed}`);
    }

    // Create usage record and update stock in transaction
    return this.prisma.$transaction(async (tx) => {
      // Record usage
      const usage = await tx.partUsage.create({
        data: {
          ...data,
          tenantId,
        },
      });

      // Decrement stock
      await tx.inventoryItem.update({
        where: { id: data.inventoryItemId },
        data: {
          quantityInStock: {
            decrement: data.quantityUsed
          }
        }
      });

      return usage;
    });
  }

  async findAllUsages(tenantId: string, filters?: {
    inventoryItemId?: string;
    extinguisherId?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    const where: any = { tenantId };

    if (filters?.inventoryItemId) {
      where.inventoryItemId = filters.inventoryItemId;
    }

    if (filters?.extinguisherId) {
      where.extinguisherId = filters.extinguisherId;
    }

    if (filters?.startDate || filters?.endDate) {
      where.usedAt = {};
      if (filters.startDate) where.usedAt.gte = filters.startDate;
      if (filters.endDate) where.usedAt.lte = filters.endDate;
    }

    return this.prisma.partUsage.findMany({
      where,
      include: {
        inventoryItem: {
          select: {
            partNumber: true,
            partName: true,
            category: true
          }
        }
      },
      orderBy: { usedAt: 'desc' }
    });
  }

  // Get usage statistics
  async getUsageStats(tenantId: string, startDate?: Date, endDate?: Date) {
    const where: any = { tenantId };

    if (startDate || endDate) {
      where.usedAt = {};
      if (startDate) where.usedAt.gte = startDate;
      if (endDate) where.usedAt.lte = endDate;
    }

    const usages = await this.prisma.partUsage.findMany({
      where,
      include: {
        inventoryItem: {
          select: {
            partNumber: true,
            partName: true,
            category: true,
            unitPrice: true
          }
        }
      }
    });

    // Calculate total cost
    const totalCost = usages.reduce((sum, usage) => {
      const cost = (usage.inventoryItem.unitPrice || 0) * usage.quantityUsed;
      return sum + cost;
    }, 0);

    // Group by category
    const byCategory: Record<string, number> = {};
    usages.forEach(usage => {
      const cat = usage.inventoryItem.category || 'Uncategorized';
      byCategory[cat] = (byCategory[cat] || 0) + usage.quantityUsed;
    });

    return {
      totalUsages: usages.length,
      totalQuantity: usages.reduce((sum, u) => sum + u.quantityUsed, 0),
      totalCost,
      byCategory
    };
  }
}
