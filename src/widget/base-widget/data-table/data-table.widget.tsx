import clsx from "clsx";
import React from "react";
import dataTableStyles from "./data-table.module.scss";
import { DataTableWidgetProps } from "@/interfaces/base-widgets.interface";
import { StyledTextWidget } from "@/widget/primitive/styled-text.widget";
import { listRevealStyle } from "@/utils/list-reveal.util";

export const DataTableWidget = React.memo<DataTableWidgetProps>(({ columns, rows, className }) => {
	const cellClass = (index: number) => clsx(
		dataTableStyles["data-table-widget__cell"],
		{
			[dataTableStyles["data-table-widget__cell--end"]]: columns[index]?.align === "end"
		}
	);

	return (
		<table className={clsx(
			dataTableStyles["data-table-widget"],
			className
		)}>
			<thead>
				<tr>
					{columns.map((column, index) => (
						<th
							key={column.key}
							className={cellClass(index)}
						>
							<StyledTextWidget
								size="s12"
								weight="w600"
								className={dataTableStyles["data-table-widget__heading"]}
							>
								{column.label}
							</StyledTextWidget>
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{rows.map((row, index) => (
					<tr
						key={row.key}
						className={dataTableStyles["data-table-widget__row"]}
						style={listRevealStyle(index)}
					>
						{row.cells.map((cell, index) => (
							<td
								key={columns[index]?.key ?? index}
								className={cellClass(index)}
							>
								<StyledTextWidget
									size="s14"
									weight="w400"
								>
									{cell}
								</StyledTextWidget>
							</td>
						))}
					</tr>
				))}
			</tbody>
		</table>
	);
});

DataTableWidget.displayName = "DataTableWidget";